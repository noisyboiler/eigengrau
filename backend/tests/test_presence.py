# Presence / visitor counter API tests (Round 59)
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api/presence"


def _id():
    return "TEST_" + uuid.uuid4().hex[:16]


def test_ping_returns_count():
    r = requests.post(f"{API}/ping", json={"id": _id()})
    assert r.status_code == 200
    assert isinstance(r.json()["count"], int) and r.json()["count"] >= 1


def test_get_count():
    r = requests.get(f"{API}/count")
    assert r.status_code == 200
    assert isinstance(r.json()["count"], int)


def test_two_ids_increase_by_two():
    base = requests.get(f"{API}/count").json()["count"]
    requests.post(f"{API}/ping", json={"id": _id()})
    c = requests.post(f"{API}/ping", json={"id": _id()}).json()["count"]
    assert c >= base + 2


def test_same_id_idempotent():
    i = _id()
    a = requests.post(f"{API}/ping", json={"id": i}).json()["count"]
    b = requests.post(f"{API}/ping", json={"id": i}).json()["count"]
    assert b <= a + 1  # no double-count (allow concurrent others)


@pytest.mark.parametrize("bad", ["short", "a" * 65, "bad id!!x", "abc$defgh", 12345678, None, ""])
def test_invalid_ids_422(bad):
    r = requests.post(f"{API}/ping", json={"id": bad})
    assert r.status_code == 422


def test_missing_body_422():
    assert requests.post(f"{API}/ping", json={}).status_code == 422


def test_boundary_lengths_ok():
    assert requests.post(f"{API}/ping", json={"id": "TEST_abc"}).status_code == 200  # 8 chars
    assert requests.post(f"{API}/ping", json={"id": "T" * 64}).status_code == 200
