# Round 45: World record nickname (/api/snake/name) - token gating, rude filter, validation, name reset on new record
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
REC = f"{BASE_URL}/api/snake/record"
NAME = f"{BASE_URL}/api/snake/name"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


def beat(s):
    cur = s.get(REC).json()["length"]
    r = s.post(REC, json={"length": cur + 1})
    assert r.status_code == 200
    d = r.json()
    assert d["length"] == cur + 1 and d["name"] == ""
    assert isinstance(d.get("token"), str) and len(d["token"]) >= 10
    return d["token"], cur + 1


class TestSnakeName:
    def test_equal_length_no_token(self, s):
        cur = s.get(REC).json()["length"]
        if cur == 0:
            pytest.skip("no record yet")
        r = s.post(REC, json={"length": cur})
        assert r.status_code == 200 and "token" not in r.json()

    def test_save_clean_name_persists(self, s):
        tok, ln = beat(s)
        r = s.post(NAME, json={"token": tok, "name": "TEST_moon"})
        assert r.status_code == 200, r.text
        assert r.json() == {"length": ln, "name": "TEST_moon"}
        assert s.get(REC).json()["name"] == "TEST_moon"

    def test_whitespace_collapsed(self, s):
        tok, _ = beat(s)
        r = s.post(NAME, json={"token": tok, "name": "  a   b.c-d "})
        assert r.status_code == 200 and r.json()["name"] == "a b.c-d"

    @pytest.mark.parametrize("rude", ["shit", "sh1t", "FUCK", "f.u.c.k", "b1tch", "a55hole", "c0ck", "p0rn"])
    def test_rude_blocked(self, s, rude):
        tok, _ = beat(s)
        r = s.post(NAME, json={"token": tok, "name": rude})
        assert r.status_code == 400, (rude, r.status_code, r.text)
        assert r.json()["detail"] == "Please pick a kinder name"
        assert s.get(REC).json()["name"] == ""

    @pytest.mark.parametrize("bad", ["abcdefghijklm", "hi!", "<b>x</b>", "emoji😀", "   ", "a/b"])
    def test_invalid_400(self, s, bad):
        tok, _ = beat(s)
        r = s.post(NAME, json={"token": tok, "name": bad})
        assert r.status_code == 400, (bad, r.status_code, r.text)

    def test_empty_and_missing_422(self, s):
        assert s.post(NAME, json={"token": "x" * 16, "name": ""}).status_code == 422
        assert s.post(NAME, json={"name": "bob"}).status_code == 422
        assert s.post(NAME, json={"token": "short", "name": "bob"}).status_code == 422

    def test_wrong_token_403(self, s):
        beat(s)
        r = s.post(NAME, json={"token": "x" * 22, "name": "bob"})
        assert r.status_code == 403

    def test_old_token_after_beaten_403_and_name_cleared(self, s):
        tok1, _ = beat(s)
        assert s.post(NAME, json={"token": tok1, "name": "first"}).status_code == 200
        tok2, _ = beat(s)
        assert s.get(REC).json()["name"] == ""
        r = s.post(NAME, json={"token": tok1, "name": "again"})
        assert r.status_code == 403
        assert s.post(NAME, json={"token": tok2, "name": "second"}).status_code == 200
        assert s.get(REC).json()["name"] == "second"

    def test_get_never_leaks_token(self, s):
        assert "token" not in s.get(REC).json()

    @pytest.mark.parametrize("innocent", ["Essex", "Peacock", "Scunthorpe", "Dickens"])
    def test_false_positives_documented(self, s, innocent):
        tok, _ = beat(s)
        r = s.post(NAME, json={"token": tok, "name": innocent})
        print("FALSE-POSITIVE CHECK", innocent, r.status_code, r.text)
