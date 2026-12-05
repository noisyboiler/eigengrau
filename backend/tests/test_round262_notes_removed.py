# Round 262: night notes backend removed; core endpoints still respond
import os
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    for line in open("/app/frontend/.env"):
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().rstrip("/")


# Root health
def test_root():
    r = requests.get(f"{BASE_URL}/api/", timeout=20)
    assert r.status_code == 200
    assert r.json()["message"] == "Hello World"


# Notes endpoints are gone
def test_notes_get_404():
    assert requests.get(f"{BASE_URL}/api/notes", timeout=20).status_code == 404


def test_notes_post_gone():
    r = requests.post(f"{BASE_URL}/api/notes", json={"text": "TEST_note"}, timeout=20)
    assert r.status_code in (404, 405)


# Status list still serialises
def test_status_list():
    r = requests.get(f"{BASE_URL}/api/status", timeout=20)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


# Auth me unauthenticated
def test_auth_me_unauth():
    r = requests.get(f"{BASE_URL}/api/auth/me", timeout=20)
    assert r.status_code in (401, 403)


# Drip router (UI removed in Round 262) - report state
def test_drip_still_mounted_info():
    r = requests.get(f"{BASE_URL}/api/drip", timeout=20)
    print("drip status", r.status_code)
    assert r.status_code in (200, 401, 403, 404)
