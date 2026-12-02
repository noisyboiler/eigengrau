# Round 217: Night Notes approval flow (held notes, owner manage/approve/delete, legacy notes still listed)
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
OWNER = {"Authorization": "Bearer test_owner_token"}
OTHER = {"Authorization": "Bearer test_session_locked"}


@pytest.fixture(scope="module")
def mongo():
    db = MongoClient(BE["MONGO_URL"])[BE["DB_NAME"]]
    exp = (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    db.users.insert_one({"user_id": "test-owner", "email": "noisyboiler@googlemail.com", "name": "Owner", "unlocked": False})
    db.user_sessions.insert_one({"user_id": "test-owner", "session_token": "test_owner_token", "expires_at": exp})
    created = []
    yield db, created
    db.users.delete_one({"user_id": "test-owner"})
    db.user_sessions.delete_one({"session_token": "test_owner_token"})
    for nid in created:
        db.night_notes.delete_one({"note_id": nid})


def public_ids():
    return {n["id"] for n in requests.get(f"{BASE_URL}/api/notes", timeout=20).json()}


class TestApproval:
    def test_held_flow(self, mongo):
        db, created = mongo
        r = requests.post(f"{BASE_URL}/api/notes", json={"text": "TEST_ r217 kettle ticking softly"}, timeout=20)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["status"] == "held" and isinstance(d["id"], str), d
        nid = d["id"]
        created.append(nid)
        assert db.night_notes.find_one({"note_id": nid})["approved"] is False
        assert nid not in public_ids()
        m = requests.get(f"{BASE_URL}/api/notes/manage", headers=OWNER, timeout=20)
        assert m.status_code == 200
        item = next(n for n in m.json() if n["id"] == nid)
        assert item["approved"] is False
        # waiting notes sort first
        assert m.json()[0]["approved"] is False
        # non-owner / anon cannot approve
        assert requests.post(f"{BASE_URL}/api/notes/{nid}/approve", timeout=20).status_code == 401
        assert requests.post(f"{BASE_URL}/api/notes/{nid}/approve", headers=OTHER, timeout=20).status_code == 403
        assert nid not in public_ids()
        a = requests.post(f"{BASE_URL}/api/notes/{nid}/approve", headers=OWNER, timeout=20)
        assert a.status_code == 200 and a.json() == {"approved": nid}
        assert nid in public_ids()
        lst = requests.get(f"{BASE_URL}/api/notes", timeout=20).json()
        assert all(set(n.keys()) == {"id", "text", "approved"} or set(n.keys()) == {"id", "text"} for n in lst)

    def test_approve_missing_404(self, mongo):
        assert requests.post(f"{BASE_URL}/api/notes/nope-{uuid.uuid4().hex}/approve", headers=OWNER, timeout=20).status_code == 404

    def test_manage_auth(self, mongo):
        assert requests.get(f"{BASE_URL}/api/notes/manage", timeout=20).status_code == 401
        assert requests.get(f"{BASE_URL}/api/notes/manage", headers=OTHER, timeout=20).status_code == 403

    def test_legacy_note_listed(self, mongo):
        db, created = mongo
        nid = "TEST_legacy_" + uuid.uuid4().hex
        created.append(nid)
        db.night_notes.insert_one({"note_id": nid, "text": "TEST_ legacy note", "created_at": datetime.now(timezone.utc).isoformat()})
        assert nid in public_ids()
        m = requests.get(f"{BASE_URL}/api/notes/manage", headers=OWNER, timeout=20).json()
        assert next(n for n in m if n["id"] == nid)["approved"] is True

    def test_delete_auth_and_owner(self, mongo):
        db, created = mongo
        nid = "TEST_del_" + uuid.uuid4().hex
        created.append(nid)
        db.night_notes.insert_one({"note_id": nid, "text": "TEST_ del", "approved": False, "created_at": datetime.now(timezone.utc).isoformat()})
        assert requests.delete(f"{BASE_URL}/api/notes/{nid}", timeout=20).status_code == 401
        assert requests.delete(f"{BASE_URL}/api/notes/{nid}", headers=OTHER, timeout=20).status_code == 403
        r = requests.delete(f"{BASE_URL}/api/notes/{nid}", headers=OWNER, timeout=20)
        assert r.status_code == 200
        assert db.night_notes.find_one({"note_id": nid}) is None

    def test_support_and_blocked_not_stored(self, mongo):
        db, _ = mongo
        before = db.night_notes.count_documents({})
        assert requests.post(f"{BASE_URL}/api/notes", json={"text": "I want to die tonight"}, timeout=20).json()["status"] == "support"
        assert requests.post(f"{BASE_URL}/api/notes", json={"text": "see foo.com"}, timeout=20).json()["status"] == "blocked"
        assert db.night_notes.count_documents({}) == before
