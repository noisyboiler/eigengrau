# Round 78: snake router removed; remaining APIs still work
import os, requests, pytest
BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')

def test_snake_record_get_404():
    r = requests.get(f"{BASE_URL}/api/snake/record")
    assert r.status_code == 404

def test_snake_record_post_404():
    r = requests.post(f"{BASE_URL}/api/snake/record", json={"score": 5, "name": "TEST_x"})
    assert r.status_code in (404, 405)

def test_root_ok():
    r = requests.get(f"{BASE_URL}/api/")
    assert r.status_code == 200 and r.json()["message"] == "Hello World"

# Auth removed in Round 281
def test_auth_me_removed_404():
    assert requests.get(f"{BASE_URL}/api/auth/me").status_code == 404
