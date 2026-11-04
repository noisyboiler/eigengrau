# Round 46: rude-word nickname filter blocks joined-up words (bigdick etc.) while allowing safe words
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
REC = f"{BASE_URL}/api/snake/record"
NAME = f"{BASE_URL}/api/snake/name"

REJECT = ["b i g dick", "bigdick", "supercock", "mycunt", "sexgod", "bigd1ck", "BigDick", "d.i.c.k", "big dick", "c0ck", "sh1t"]
ACCEPT = ["Essex", "Middlesex", "Peacock", "Hitchcock", "Dickens", "Scunthorpe", "cocktail", "Grape", "arsenal", "Luna"]
# Probes: SAFE-word removal may splice letters into a rude word (e.g. cu+essex+nt -> cunt)
BYPASS = ["cuessexnt", "diessexck", "cograpeck"]


@pytest.fixture(scope="module")
def token():
    s = requests.Session()
    cur = s.get(REC).json()["length"]
    r = s.post(REC, json={"length": cur + 1})
    assert r.status_code == 200
    tok = r.json().get("token")
    assert isinstance(tok, str) and len(tok) >= 10
    return tok


class TestJoinedRude:
    @pytest.mark.parametrize("name", REJECT)
    def test_rejects(self, token, name):
        r = requests.post(NAME, json={"token": token, "name": name})
        assert r.status_code == 400, f"{name}: {r.status_code} {r.text}"
        assert "kinder" in r.json()["detail"]

    @pytest.mark.parametrize("name", ACCEPT)
    def test_accepts(self, token, name):
        r = requests.post(NAME, json={"token": token, "name": name})
        assert r.status_code == 200, f"{name}: {r.status_code} {r.text}"
        assert r.json()["name"] == name
        assert requests.get(REC).json()["name"] == name

    @pytest.mark.parametrize("name", BYPASS)
    def test_safe_splice_bypass(self, token, name):
        r = requests.post(NAME, json={"token": token, "name": name})
        assert r.status_code == 400, f"bypass {name}: {r.status_code} {r.text}"
