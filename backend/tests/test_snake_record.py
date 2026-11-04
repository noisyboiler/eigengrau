# Shared snake world record API (/api/snake/record): GET, $max POST, validation
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
URL = f"{BASE_URL}/api/snake/record"


@pytest.fixture
def s():
    return requests.Session()


class TestSnakeRecord:
    def test_get_shape(self, s):
        r = s.get(URL)
        assert r.status_code == 200
        d = r.json()
        assert set(d.keys()) == {"length"}
        assert isinstance(d["length"], int)

    def test_post_higher_then_lower_keeps_max(self, s):
        cur = s.get(URL).json()["length"]
        hi = cur + 7
        r = s.post(URL, json={"length": hi})
        assert r.status_code == 200 and r.json()["length"] == hi
        assert s.get(URL).json()["length"] == hi
        r = s.post(URL, json={"length": 1})
        assert r.status_code == 200 and r.json()["length"] == hi
        assert s.get(URL).json()["length"] == hi

    def test_bounds_accept(self, s):
        assert s.post(URL, json={"length": 1}).status_code == 200

    @pytest.mark.parametrize("bad", [0, -5, 20001, 10**9, "abc", 3.5, None, [], {}])
    def test_invalid_422(self, s, bad):
        r = s.post(URL, json={"length": bad})
        assert r.status_code == 422, (bad, r.status_code, r.text)

    def test_missing_body_422(self, s):
        assert s.post(URL, json={}).status_code == 422
        assert s.post(URL, data="notjson", headers={"Content-Type": "application/json"}).status_code == 422

    def test_numeric_string_coercion(self, s):
        # pydantic lax mode may coerce "5" -> 5; document behaviour
        r = s.post(URL, json={"length": "5"})
        print("string '5' ->", r.status_code, r.text)
        assert r.status_code in (200, 422)
