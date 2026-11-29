# Round 191: drip mode settings API (/api/drip) - auth, defaults, persistence, validation, isolation
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
DRIP = "test_drip_session_token"
OTHER = "test_session_locked"
DEFAULTS = {"sound": "tap", "interval": 4.0, "variation": 0.3, "volume": 0.6}


def h(tok):
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


@pytest.fixture(scope="module", autouse=True)
def restore_drip_user():
    orig = requests.get(f"{BASE_URL}/api/drip", headers=h(DRIP)).json()
    yield
    requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=orig)


def test_get_requires_auth():
    r = requests.get(f"{BASE_URL}/api/drip")
    assert r.status_code == 401


def test_put_requires_auth():
    r = requests.put(f"{BASE_URL}/api/drip", json=DEFAULTS)
    assert r.status_code == 401


def test_invalid_token_401():
    r = requests.get(f"{BASE_URL}/api/drip", headers=h("nope_invalid"))
    assert r.status_code == 401


def test_get_shape():
    r = requests.get(f"{BASE_URL}/api/drip", headers=h(DRIP))
    assert r.status_code == 200
    d = r.json()
    assert set(d.keys()) == {"sound", "interval", "variation", "volume"}


def test_put_persists():
    body = {"sound": "gutter", "interval": 1.5, "variation": 0.0, "volume": 0.35}
    r = requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=body)
    assert r.status_code == 200 and r.json() == body
    g = requests.get(f"{BASE_URL}/api/drip", headers=h(DRIP)).json()
    assert g == body


def test_cookie_auth_works():
    r = requests.get(f"{BASE_URL}/api/drip", cookies={"session_token": DRIP})
    assert r.status_code == 200


@pytest.mark.parametrize("bad", [
    {"sound": "ocean"}, {"interval": 0.4}, {"interval": 21}, {"variation": -0.1},
    {"variation": 1.1}, {"volume": 0.05}, {"volume": 1.5}, {"interval": "abc"},
])
def test_invalid_422(bad):
    r = requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json={**DEFAULTS, **bad})
    assert r.status_code == 422


def test_isolation():
    body = {"sound": "rain", "interval": 7.0, "variation": 0.9, "volume": 0.9}
    requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=body)
    other = requests.get(f"{BASE_URL}/api/drip", headers=h(OTHER))
    assert other.status_code == 200
    assert other.json() != body
    assert other.json() == DEFAULTS  # locked user has never saved
