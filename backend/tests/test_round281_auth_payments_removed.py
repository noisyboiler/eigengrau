# Round 281: auth, payments, drip routers removed; root + presence remain
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")


def test_root_ok():
    r = requests.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert r.json()["message"] == "Hello World"


@pytest.mark.parametrize("method,path", [
    ("get", "/api/auth/me"),
    ("post", "/api/auth/session"),
    ("get", "/api/auth/session"),
    ("post", "/api/auth/logout"),
    ("post", "/api/payments/checkout"),
    ("get", "/api/payments/status/x"),
    ("post", "/api/stripe/webhook"),
    ("get", "/api/drip"),
    ("post", "/api/drip"),
])
def test_removed_routes_404(method, path):
    r = getattr(requests, method)(f"{BASE_URL}{path}", json={})
    assert r.status_code == 404, f"{path} -> {r.status_code}"


def test_presence_still_exists():
    r = requests.get(f"{BASE_URL}/api/presence/count")
    assert r.status_code == 200
    assert isinstance(r.json()["count"], int)
    p = requests.post(f"{BASE_URL}/api/presence/ping", json={"id": "TEST_r281abcd"})
    assert p.status_code == 200
