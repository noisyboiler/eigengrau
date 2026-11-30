# Round 191: drip mode settings API (/api/drip) - auth, defaults, persistence, validation, isolation
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
DRIP = "test_drip_session_token"
OTHER = "test_session_locked"
DEFAULTS = {"sound": "tap", "interval": 4.0, "variation": 0.3, "volume": 0.6, "fade_after": 0}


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
    assert set(d.keys()) == {"sound", "interval", "variation", "volume", "fade_after"}


def test_put_persists():
    body = {"sound": "gutter", "interval": 1.5, "variation": 0.0, "volume": 0.35, "fade_after": 0}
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
    {"fade_after": 15}, {"fade_after": 45}, {"fade_after": 90}, {"fade_after": -30}, {"fade_after": "abc"},
])
def test_invalid_422(bad):
    r = requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json={**DEFAULTS, **bad})
    assert r.status_code == 422


def test_isolation():
    body = {"sound": "rain", "interval": 7.0, "variation": 0.9, "volume": 0.9, "fade_after": 60}
    requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=body)
    other = requests.get(f"{BASE_URL}/api/drip", headers=h(OTHER))
    assert other.status_code == 200
    assert other.json() != body
    assert other.json() == DEFAULTS  # locked user has never saved


# Round 197: fade_after saves 0/30/60 to the account
@pytest.mark.parametrize("m", [30, 60, 0])
def test_fade_after_persists(m):
    body = {**DEFAULTS, "fade_after": m}
    r = requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=body)
    assert r.status_code == 200 and r.json()["fade_after"] == m
    assert requests.get(f"{BASE_URL}/api/drip", cookies={"session_token": DRIP}).json()["fade_after"] == m


def test_fade_after_missing_defaults_zero():
    body = {k: v for k, v in DEFAULTS.items() if k != "fade_after"}
    r = requests.put(f"{BASE_URL}/api/drip", headers=h(DRIP), json=body)
    assert r.status_code == 200 and r.json()["fade_after"] == 0
