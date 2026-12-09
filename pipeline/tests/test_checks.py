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


def test_derived_names():
    nda = geopandas.GeoDataFrame({"borough": ["Brooklyn", "Richmond"], "nda": ["2.0", "10.0"]}, geometry=[IN_NYC] * 2)
    mc = geopandas.GeoDataFrame({"BoroCode": [1], "MuniCourt": ["05"]}, geometry=[IN_NYC])
    assert standardize(nda, "nda", {})["nameCol"].tolist() == ["302", "510"]
    # Socrata could start sending nda as a number
    nda["nda"] = [2.0, 10.0]
    assert standardize(nda, "nda", {})["nameCol"].tolist() == ["302", "510"]
    assert standardize(mc, "mc", {})["nameCol"].tolist() == ["105"]
