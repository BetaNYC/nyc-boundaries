"""Builds the Boundaries Map tables from live sources

`build` fetches, standardizes and checks every layer in sources.yaml
Any failed layer stops the build before it touches the database
"""

import json
import os
import sys
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlparse

import geopandas
import pandas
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
    features = []
    while True:
        page = get_json(
            session,
            query,
            where="1=1",
            outFields="*",
            outSR=4326,
            f="geojson",
            # A fixed order keeps pages from overlapping or skipping features
            orderByFields="OBJECTID",
            resultOffset=len(features),
        )
        features += page["features"]
        # GeoJSON responses put the paging flag under "properties"
        more = page.get("properties", {}).get("exceededTransferLimit")
        # An empty page ends the loop even if the flag is set
        if not more or not page["features"]:
            break
    gdf = geopandas.GeoDataFrame.from_features(features, crs="EPSG:4326")
    last_edit = datetime.fromtimestamp(info["editingInfo"]["dataLastEditDate"] / 1000, UTC)
    return gdf, count, last_edit.isoformat()


def fetch_socrata(session, url):
    """Returns a Socrata dataset's features, its row count, and its last data update"""
    count = get_json(session, f"{url}.json", **{"$select": "count(*)"})[0]["count"]
    # Every source is far below this limit
    # The count check catches one that outgrows it
    collection = get_json(session, f"{url}.geojson", **{"$limit": 50000})
    info = get_json(session, url.replace("/resource/", "/api/views/") + ".json")
    gdf = geopandas.GeoDataFrame.from_features(collection["features"], crs="EPSG:4326")
    last_edit = datetime.fromtimestamp(info["rowsUpdatedAt"], UTC)
    return gdf, int(count), last_edit.isoformat()


def fetch_github(session, url):
    """Returns a GitHub-hosted GeoJSON file's features and the date of its last commit"""
    collection = get_json(session, url)
    owner, repo, branch, path = urlparse(url).path.lstrip("/").split("/", 3)
    commits = get_json(
        session,
        f"https://api.github.com/repos/{owner}/{repo}/commits",
        path=path,
        sha=branch,
        per_page=1,
    )
    gdf = geopandas.GeoDataFrame.from_features(collection["features"], crs="EPSG:4326")
    # A plain file reports no count of its own
    return gdf, len(gdf), commits[0]["commit"]["committer"]["date"]


FETCHERS = {"arcgis": fetch_arcgis, "socrata": fetch_socrata, "github": fetch_github}

BOROUGH_CODES = {"Manhattan": "1", "Bronx": "2", "Brooklyn": "3", "Queens": "4", "Richmond": "5"}


def whole_number_text(series):
    """Turns "2.0", 2.0 or 2 into "2" and keeps missing values missing"""
    return pandas.to_numeric(series).astype("Int64").astype("string")


# Names built from several fields, in the borough-code-plus-number form community districts use
DERIVED_NAMES = {
    "nda": lambda gdf: gdf["borough"].map(BOROUGH_CODES) + whole_number_text(gdf["nda"]).str.zfill(2),
    "mc": lambda gdf: whole_number_text(gdf["BoroCode"]) + gdf["MuniCourt"],
}


def standardize(gdf, source_id, src):
    """Reduces a layer to id, nameCol, an optional nameAlt, and a valid geometry"""
    if "exclude" in src:
        gdf = gdf.query(f"not ({src['exclude']})")
    out = geopandas.GeoDataFrame(geometry=gdf.geometry.make_valid(), crs="EPSG:4326")
    out["id"] = source_id
    names = DERIVED_NAMES[source_id](gdf) if source_id in DERIVED_NAMES else gdf[src["nameCol"]]
    # strip() also removes the non-breaking spaces some sources leave on names
    out["nameCol"] = names.fillna("").astype(str).str.strip()
    if "nameAlt" in src:
        out["nameAlt"] = gdf[src["nameAlt"]].fillna("").astype(str).str.strip()
    return out


def check_source(gdf, source_id, src, fetched_count, source_count, public_count):
    """Returns one message per failed check

    fetched_count is the layer's size before standardize() drops excluded features
    An empty list means the layer passed
    """
    failures = []
    if fetched_count != source_count:
        failures.append(f"fetched {fetched_count} features, but the source reports {source_count}")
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
            raw, source_count, last_edit = FETCHERS[src["type"]](session, src["url"])
            if raw.empty:
                failures.append(f"{source_id}: the source returned no features")
                continue
            gdf = standardize(raw, source_id, src)
        except Exception as error:
            failures.append(f"{source_id}: {error!r}")
            continue
        failures += check_source(gdf, source_id, src, len(raw), source_count, counts.get(source_id, 0))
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
