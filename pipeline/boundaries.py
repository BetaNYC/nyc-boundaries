"""Builds the Boundaries Map tables from live sources

`build` fetches, standardizes and checks every layer in sources.yaml
Any failed layer stops the build before it touches the database
"""

import json
import os
import sys
from datetime import UTC, datetime
from pathlib import Path

import geopandas
import psycopg
import requests
import yaml
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

SOURCES = yaml.safe_load((Path(__file__).parent / "sources.yaml").read_text())

# A box a little larger than the five boroughs (west, south, east, north)
# A layer outside it was likely served in the wrong coordinate system
NYC_BOUNDS = (-74.3, 40.45, -73.65, 40.95)


def make_session():
    session = requests.Session()
    retry = Retry(total=5, backoff_factor=1, status_forcelist=[429, 500, 502, 503, 504])
    session.mount("https://", HTTPAdapter(max_retries=retry))
    session.headers["User-Agent"] = "nyc-boundaries-pipeline"
    return session


def get_json(session, url, **params):
    response = session.get(url, params=params, timeout=60)
    response.raise_for_status()
    body = response.json()
    # ArcGIS reports errors with HTTP 200 and an "error" key
    if "error" in body:
        raise RuntimeError(f"{url}: {body['error']}")
    return body


def fetch_arcgis(session, url):
    """Returns an ArcGIS layer's features, its reported count, and its last data edit"""
    info = get_json(session, url, f="json")
    query = f"{url}/query"
    count = get_json(session, query, where="1=1", returnCountOnly="true", f="json")["count"]
    collection = get_json(
        session, query, where="1=1", outFields="*", outSR=4326, f="geojson", orderByFields="OBJECTID"
    )
    gdf = geopandas.GeoDataFrame.from_features(collection["features"], crs="EPSG:4326")
    last_edit = datetime.fromtimestamp(info["editingInfo"]["dataLastEditDate"] / 1000, UTC)
    return gdf, count, last_edit.isoformat()


def standardize(gdf, source_id, src):
    """Reduces a layer to id, nameCol, an optional nameAlt, and a valid geometry"""
    out = geopandas.GeoDataFrame(geometry=gdf.geometry.make_valid(), crs="EPSG:4326")
    out["id"] = source_id
    out["nameCol"] = gdf[src["nameCol"]].fillna("").astype(str)
    if "nameAlt" in src:
        out["nameAlt"] = gdf[src["nameAlt"]].fillna("").astype(str)
    return out


def check_source(gdf, source_id, src, source_count, public_count):
    """Returns one message per failed check

    An empty list means the layer passed
    """
    failures = []
    if len(gdf) != source_count:
        failures.append(f"fetched {len(gdf)} features, but the source reports {source_count}")
    if len(gdf) < 0.9 * public_count:
        failures.append(f"{len(gdf)} features is under 90% of the {public_count} in public")
    if (gdf.geometry.isna() | gdf.geometry.is_empty).any():
        failures.append("some geometries are empty")
    west, south, east, north = NYC_BOUNDS
    minx, miny, maxx, maxy = gdf.total_bounds
    if minx < west or miny < south or maxx > east or maxy > north:
        failures.append(f"extent {gdf.total_bounds.round(3).tolist()} is outside NYC")
    # standardize() fills missing names with ""
    if (gdf["nameCol"] == "").any():
        failures.append("some nameCol values are blank")
    if src.get("unique") and gdf["nameCol"].duplicated().any():
        failures.append("nameCol has duplicates")
    return [f"{source_id}: {message}" for message in failures]


def public_counts():
    with psycopg.connect(os.environ["PG_DSN"]) as conn:
        rows = conn.execute("SELECT id, count(*) FROM public.all_bounds_new GROUP BY id").fetchall()
    return dict(rows)


def build():
    session = make_session()
    counts = public_counts()
    fetched_at = datetime.now(UTC).isoformat()
    manifest, failures = [], []
    for source_id, src in SOURCES.items():
        # Record one layer's error and keep checking the rest
        try:
            raw, source_count, last_edit = fetch_arcgis(session, src["url"])
            if raw.empty:
                failures.append(f"{source_id}: the source returned no features")
                continue
            gdf = standardize(raw, source_id, src)
        except Exception as error:
            failures.append(f"{source_id}: {error!r}")
            continue
        failures += check_source(gdf, source_id, src, source_count, counts.get(source_id, 0))
        manifest.append(
            {
                "id": source_id,
                "endpoint": src["url"],
                "last_edit": last_edit,
                "count": len(gdf),
                "fetched_at": fetched_at,
            }
        )
        print(f"{source_id}: {len(gdf)} features, last edited {last_edit}", file=sys.stderr)
    if failures:
        sys.exit("Build stopped. Nothing was loaded.\n" + "\n".join(failures))
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    commands = {"build": build}
    if len(sys.argv) != 2 or sys.argv[1] not in commands:
        sys.exit(f"usage: boundaries.py {'|'.join(commands)}")
    commands[sys.argv[1]]()
