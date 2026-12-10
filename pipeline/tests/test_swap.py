import json
from pathlib import Path

import pytest

import boundaries


class FakeConn:
    """Answers to_regclass for the tables in `present` and returns `manifest` for any other query"""

    def __init__(self, present=(), manifest=None):
        self.present = present
        self.manifest = manifest

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=()):
        if "to_regclass" in sql:
            table = params[0].split(".")[1]
            row = (params[0] if table in self.present else None,)
        else:
            row = (self.manifest,)
        return type("Result", (), {"fetchone": lambda _: row})()


def test_guard_refuses_without_manifest():
    with pytest.raises(SystemExit, match="build_manifest"):
        boundaries.require_manifest(FakeConn(present=boundaries.CONTRACT_TABLES))


def test_guard_refuses_without_tables():
    with pytest.raises(SystemExit, match="all_bounds_new_simp"):
        boundaries.require_manifest(FakeConn(present=("build_manifest", "all_bounds_new")))


def test_guard_passes_complete_build():
    boundaries.require_manifest(FakeConn(present=("build_manifest", *boundaries.CONTRACT_TABLES)))


class FakeS3:
    def __init__(self):
        self.uploads = {}

    def upload_file(self, path, bucket, key):
        self.uploads[key] = (bucket, Path(path).read_bytes())

    def put_object(self, Bucket, Key, Body):
        self.uploads[Key] = (Bucket, Body)


def test_dump_uploads_dump_and_manifest(monkeypatch):
    s3 = FakeS3()
    commands = []

    def fake_pg_dump(args, check):
        commands.append(args)
        Path(args[args.index("-f") + 1]).write_bytes(b"dump")

    monkeypatch.setattr(boundaries, "connect", lambda: FakeConn(present=("build_manifest",), manifest=[{"id": "cd", "count": 71}]))
    monkeypatch.setattr(boundaries.boto3, "client", lambda service, region_name: s3)
    monkeypatch.setattr(boundaries.subprocess, "run", fake_pg_dump)
    boundaries.dump()

    (args,) = commands
    assert [args[i + 1] for i, a in enumerate(args) if a == "-t"] == [f"public.{t}" for t in boundaries.CONTRACT_TABLES]
    dump_key, json_key = sorted(s3.uploads)
    assert dump_key.startswith("boundaries/") and dump_key.endswith(".dump")
    # The manifest shares the dump's timestamp
    assert json_key == dump_key.removesuffix(".dump") + ".json"
    assert s3.uploads[dump_key] == (boundaries.DUMP_BUCKET, b"dump")
    assert json.loads(s3.uploads[json_key][1]) == [{"id": "cd", "count": 71}]


def test_dump_refuses_an_unswapped_build(monkeypatch):
    # After build and before swap, the manifest describes staging, not public
    complete_build = ("build_manifest", *boundaries.CONTRACT_TABLES)
    monkeypatch.setattr(boundaries, "connect", lambda: FakeConn(present=complete_build, manifest=[]))
    with pytest.raises(SystemExit, match="Dump refused"):
        boundaries.dump()


def test_dump_refuses_without_a_manifest(monkeypatch):
    monkeypatch.setattr(boundaries, "connect", lambda: FakeConn(present=()))
    with pytest.raises(SystemExit, match="Dump refused"):
        boundaries.dump()
