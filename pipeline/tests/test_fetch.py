from boundaries import fetch_arcgis

URL = "https://example.test/FeatureServer/0"


class FakeResponse:
    def __init__(self, body):
        self.body = body

    def raise_for_status(self):
        pass

    def json(self):
        return self.body


class FakeArcGIS:
    """Serves a layer of `total` features in pages of `page_size` like ArcGIS"""

    def __init__(self, total, page_size, flag_on_empty_page=False):
        self.total = total
        self.page_size = page_size
        self.flag_on_empty_page = flag_on_empty_page
        self.offsets = []

    def get(self, url, params, timeout):
        if url == URL:
            return FakeResponse({"editingInfo": {"dataLastEditDate": 0}})
        if params.get("returnCountOnly"):
            return FakeResponse({"count": self.total})
        offset = params["resultOffset"]
        self.offsets.append(offset)
        ids = range(offset, min(offset + self.page_size, self.total))
        features = [
            {"type": "Feature", "properties": {"OBJECTID": i}, "geometry": {"type": "Point", "coordinates": [-74, 40.7]}}
            for i in ids
        ]
        more = offset + self.page_size < self.total or self.flag_on_empty_page
        return FakeResponse({"type": "FeatureCollection", "features": features, "properties": {"exceededTransferLimit": more}})


def test_pages_until_the_flag_clears():
    server = FakeArcGIS(total=78, page_size=77)
    gdf, count, _ = fetch_arcgis(server, URL)
    assert server.offsets == [0, 77]
    assert len(gdf) == count == 78
    assert gdf["OBJECTID"].is_unique


def test_empty_page_stops_the_loop():
    server = FakeArcGIS(total=3, page_size=2, flag_on_empty_page=True)
    gdf, _, _ = fetch_arcgis(server, URL)
    assert server.offsets == [0, 2, 3]
    assert len(gdf) == 3
