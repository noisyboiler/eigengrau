# Round 211: Night Notes API (POST/GET /api/notes, owner manage/delete, filters, self-harm support, rate limit)
import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient

FE = dotenv_values("/app/frontend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FE["REACT_APP_BACKEND_URL"]).rstrip("/")
BE = dotenv_values("/app/backend/.env")
OWNER_TOKEN = "test_owner_token"


def ip():
    return f"10.211.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}"


def post(text, xff=None):
    return requests.post(f"{BASE_URL}/api/notes", json={"text": text}, headers={"X-Forwarded-For": xff or ip()}, timeout=20)


@pytest.fixture(scope="module")
def mongo():
    db = MongoClient(BE["MONGO_URL"])[BE["DB_NAME"]]
    exp = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    db.users.insert_one({"user_id": "test-owner", "email": "noisyboiler@googlemail.com", "name": "Owner", "unlocked": False})
    db.user_sessions.insert_one({"user_id": "test-owner", "session_token": OWNER_TOKEN, "expires_at": exp})
    created = []
    yield db, created
    db.users.delete_one({"user_id": "test-owner"})
    db.user_sessions.delete_one({"session_token": OWNER_TOKEN})
    for nid in created:
        db.night_notes.delete_one({"note_id": nid})


class TestNotes:
    def test_ok_and_list(self, mongo):
        db, created = mongo
        r = post("TEST_ quiet night, kettle ticking")
        assert r.status_code == 200
        d = r.json()
        assert d["status"] == "ok" and isinstance(d["id"], str)
        created.append(d["id"])
        lst = requests.get(f"{BASE_URL}/api/notes", timeout=20).json()
        assert len(lst) <= 60
        assert any(n["id"] == d["id"] for n in lst)
        assert all(set(n.keys()) == {"id", "text"} for n in lst)

    @pytest.mark.parametrize("t", ["see http://x.org", "go to www.foo", "visit foo.com tonight", "mail a@b.com",
                                   "mail me a (at) b (dot) com", "ring 07700 900123", "call +44 20 7946 0958"])
    def test_blocked_contact(self, t):
        d = post(t).json()
        assert d["status"] == "blocked" and d["reason"], (t, d)

    @pytest.mark.parametrize("t", ["what a shit night", "sh1t night", "fuck this", "fucking awake", "you b1tch"])
    def test_blocked_abuse(self, t):
        d = post(t).json()
        assert d["status"] == "blocked", (t, d)

    @pytest.mark.parametrize("t", ["I want to die", "thinking about suicide", "hurting myself again", "I might kill myself"])
    def test_support_not_stored(self, mongo, t):
        db, _ = mongo
        d = post(t).json()
        assert d == {"status": "support"}
        assert db.night_notes.find_one({"text": t}) is None

    def test_length_validation(self):
        assert post("x" * 141).status_code == 422
        assert post("a").status_code == 422
        assert post("   a   ").status_code == 422

    def test_rate_limit(self, mongo):
        _, created = mongo
        x = ip()
        for k in range(5):
            d = post(f"TEST_ rl note {k}", x).json()
            assert d["status"] == "ok"
            created.append(d["id"])
        d = post("TEST_ rl note 6", x).json()
        assert d["status"] == "blocked" and "later" in d["reason"]

    def test_manage_auth(self, mongo):
        _, created = mongo
        assert requests.get(f"{BASE_URL}/api/notes/manage", timeout=20).status_code == 401
        assert requests.delete(f"{BASE_URL}/api/notes/abc", timeout=20).status_code == 401
        h = {"Authorization": "Bearer test_session_locked"}
        assert requests.get(f"{BASE_URL}/api/notes/manage", headers=h, timeout=20).status_code == 403
        assert requests.delete(f"{BASE_URL}/api/notes/abc", headers=h, timeout=20).status_code == 403

    def test_owner_manage_delete(self, mongo):
        _, created = mongo
        nid = post("TEST_ owner delete me").json()["id"]
        h = {"Authorization": f"Bearer {OWNER_TOKEN}"}
        lst = requests.get(f"{BASE_URL}/api/notes/manage", headers=h, timeout=20)
        assert lst.status_code == 200 and any(n["id"] == nid for n in lst.json())
        r = requests.delete(f"{BASE_URL}/api/notes/{nid}", cookies={"session_token": OWNER_TOKEN}, timeout=20)
        assert r.status_code == 200 and r.json()["removed"] == nid
        assert requests.delete(f"{BASE_URL}/api/notes/{nid}", headers=h, timeout=20).status_code == 404
        assert not any(n["id"] == nid for n in requests.get(f"{BASE_URL}/api/notes", timeout=20).json())

    # False-positive probes (benign notes that should be OK)
    @pytest.mark.parametrize("t", ["TEST_ I spend my nights reading", "TEST_ the weekend it was quiet", "TEST_ I recommend it, chamomile tea"])
    def test_benign_not_support(self, mongo, t):
        _, created = mongo
        d = post(t).json()
        if d.get("id"):
            created.append(d["id"])
        assert d["status"] == "ok", (t, d)
