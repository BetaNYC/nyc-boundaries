import geopandas
from shapely.geometry import Point, Polygon, box

from boundaries import check_source, standardize

IN_NYC = box(-74.0, 40.70, -73.99, 40.71)


def layer(names, geometries):
    return geopandas.GeoDataFrame({"nameCol": names}, geometry=geometries, crs="EPSG:4326")


def test_good_layer_passes():
    gdf = layer(["101", "102"], [IN_NYC, IN_NYC])
    failures = check_source(gdf, "cd", {"unique": True}, fetched_count=2, source_count=2, public_count=2)
    assert failures == []


def test_every_failure_is_reported():
    gdf = layer(["101", "101", ""], [IN_NYC, Point(0, 0).buffer(1), Polygon()])
    failures = check_source(gdf, "cd", {"unique": True}, fetched_count=3, source_count=4, public_count=10)
    # count mismatch, under 90%, empty geometry, outside NYC, blank name, duplicate name
    assert len(failures) == 6, failures
    assert all(f.startswith("cd: ") for f in failures)


def test_excluded_features_are_dropped():
    raw = geopandas.GeoDataFrame(
        {"GEONAME": ["Chelsea", ""], "GEOCODE": [306, 0]}, geometry=[IN_NYC, IN_NYC], crs="EPSG:4326"
    )
    out = standardize(raw, "uhf", {"nameCol": "GEONAME", "exclude": "GEOCODE == 0"})
    assert out["nameCol"].tolist() == ["Chelsea"]


def derived(source_id, **columns):
    gdf = geopandas.GeoDataFrame(columns, geometry=[IN_NYC] * len(next(iter(columns.values()))))
    return standardize(gdf, source_id, {})["nameCol"].tolist()


def test_derived_names():
    boroughs = ["Brooklyn", "Richmond"]
    assert derived("nda", borough=boroughs, nda=["2.0", "10.0"]) == ["302", "510"]
    assert derived("nda", borough=boroughs, nda=[2.0, 10.0]) == ["302", "510"]
    assert derived("mc", BoroCode=[1, 2], MuniCourt=["05", "10"]) == ["105", "210"]


def test_missing_parts_give_blank_names():
    # A blank name fails check_source
    assert derived("nda", borough=["Brooklyn", "Richmond"], nda=["2.0", None]) == ["302", ""]
    # One missing BoroCode must not turn the others into "1.005"
    assert derived("mc", BoroCode=[1, None], MuniCourt=["05", "10"]) == ["105", ""]


def test_names_are_trimmed():
    raw = geopandas.GeoDataFrame({"name": ["Bushwick\xa0", " Inwood "]}, geometry=[IN_NYC] * 2)
    assert standardize(raw, "trie", {"nameCol": "name"})["nameCol"].tolist() == ["Bushwick", "Inwood"]
