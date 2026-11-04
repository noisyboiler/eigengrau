# Round 45 retest: holder extending own record keeps name/token; challenger clears; rude filter false positives fixed
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
REC = f"{BASE_URL}/api/snake/record"
NAME = f"{BASE_URL}/api/snake/name"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


def beat(s, token=None, by=1):
    cur = s.get(REC).json()["length"]
    r = s.post(REC, json={"length": cur + by, "token": token})
    assert r.status_code == 200
    return r.json(), cur + by


class TestHolderExtend:
    def test_holder_extend_keeps_name_and_token(self, s):
        d, _ = beat(s)
        tok = d["token"]
        assert s.post(NAME, json={"token": tok, "name": "TEST_Luna"}).status_code == 200
        for i in range(3):
            d2, ln = beat(s, token=tok, by=2)
            assert d2["token"] == tok
            assert d2["name"] == "TEST_Luna" and d2["length"] == ln
        g = s.get(REC).json()
        assert g == {"length": ln, "name": "TEST_Luna"}
        # holder can still edit name with same token
        assert s.post(NAME, json={"token": tok, "name": "TEST_Nova"}).json()["name"] == "TEST_Nova"

    def test_challenger_clears_name_old_token_403(self, s):
        d, _ = beat(s)
        old = d["token"]
        s.post(NAME, json={"token": old, "name": "TEST_Old"})
        d2, _ = beat(s)  # no token = different browser
        assert d2["name"] == "" and d2["token"] != old
        assert s.post(NAME, json={"token": old, "name": "TEST_x"}).status_code == 403
        d3, _ = beat(s, token="wrongtoken1234")  # wrong token also challenger
        assert d3["name"] == "" and d3["token"] not in (old, "wrongtoken1234")

    def test_holder_token_lower_length_no_change(self, s):
        d, ln = beat(s)
        tok = d["token"]
        s.post(NAME, json={"token": tok, "name": "TEST_Keep"})
        r = s.post(REC, json={"length": ln - 1 if ln > 1 else 1, "token": tok}).json()
        assert r["length"] == ln and r["name"] == "TEST_Keep" and "token" not in r
        r = s.post(REC, json={"length": ln, "token": tok}).json()
        assert r["name"] == "TEST_Keep" and "token" not in r


class TestRudeFilter:
    @pytest.mark.parametrize("ok", ["Essex", "Sussex", "Peacock", "Hitchcock", "Scunthorpe", "Dickens"])
    def test_false_positives_accepted(self, s, ok):
        d, _ = beat(s)
        r = s.post(NAME, json={"token": d["token"], "name": ok})
        assert r.status_code == 200, (ok, r.text)
        assert r.json()["name"] == ok

    @pytest.mark.parametrize("bad", ["big dick", "c0ck", "sh1t", "fuckface", "BIG DICK", "d1ck"])
    def test_rude_rejected(self, s, bad):
        d, _ = beat(s)
        r = s.post(NAME, json={"token": d["token"], "name": bad})
        assert r.status_code == 400, (bad, r.text)
        assert r.json()["detail"] == "Please pick a kinder name"

    @pytest.mark.parametrize("probe", ["bigdick", "sexy.girl", "cock_a", "my-cunt"])
    def test_probe_gaps(self, s, probe):
        # informational: squashed compound words with short roots
        d, _ = beat(s)
        r = s.post(NAME, json={"token": d["token"], "name": probe})
        print(f"PROBE {probe!r} -> {r.status_code}")
