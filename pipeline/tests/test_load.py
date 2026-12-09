import geopandas
from shapely.geometry import box

import boundaries


def test_load_never_touches_public(monkeypatch):
    calls = []
    monkeypatch.setattr(boundaries.subprocess, "run", lambda args, check: calls.append(args))
    layer = geopandas.GeoDataFrame(
        {"id": ["cd"], "nameCol": ["101"]}, geometry=[box(-74.0, 40.70, -73.99, 40.71)], crs="EPSG:4326"
    )
    boundaries.load([layer])
    (args,) = calls
    # An unqualified name with -overwrite deletes public.all_bounds_new
    assert args[args.index("-nln") + 1] == "staging.all_bounds_new"
    assert "-overwrite" not in args
