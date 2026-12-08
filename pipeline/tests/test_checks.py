import geopandas
from shapely.geometry import Point, Polygon, box

from boundaries import check_source

IN_NYC = box(-74.0, 40.70, -73.99, 40.71)


def layer(names, geometries):
    return geopandas.GeoDataFrame({"nameCol": names}, geometry=geometries, crs="EPSG:4326")


def test_good_layer_passes():
    gdf = layer(["101", "102"], [IN_NYC, IN_NYC])
    assert check_source(gdf, "cd", {"unique": True}, source_count=2, public_count=2) == []


def test_every_failure_is_reported():
    gdf = layer(["101", "101", ""], [IN_NYC, Point(0, 0).buffer(1), Polygon()])
    failures = check_source(gdf, "cd", {"unique": True}, source_count=4, public_count=10)
    # count mismatch, under 90%, empty geometry, outside NYC, blank name, duplicate name
    assert len(failures) == 6, failures
    assert all(f.startswith("cd: ") for f in failures)
