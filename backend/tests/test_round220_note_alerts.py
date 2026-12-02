# Round 220: New Note Alerts - POST /api/notes stays fast, owner email throttled to 1 per 10 min
import os
import time
import pytest
import requests
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv("/app/frontend/.env")
load_dotenv("/app/backend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
db = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
CREATED = []


@pytest.fixture(scope="module", autouse=True)
def cleanup():
    yield
    for nid in CREATED:
        db.night_notes.delete_one({"note_id": nid})


# alert email HTML: no forms/links, text escaped
def test_alert_html_safe():
    import sys
    sys.path.insert(0, "/app/backend")
    from mailer import _assert_safe_email
    from html import escape
    _assert_safe_email("Eigengrau: a night note is waiting", f"<p>{escape('<b>hi</b> & <form>')}</p>")
    with pytest.raises(ValueError):
        _assert_safe_email("x", "<form><input></form>")


# first post: fast, held, meta alert set (one real email)
def test_post_held_fast_and_alert_meta():
    t0 = time.time()
    r = requests.post(f"{BASE_URL}/api/notes", json={"text": "TEST_ quiet <rain> & stars tonight"}, timeout=15)
    dt = time.time() - t0
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "held" and isinstance(d["id"], str)
    CREATED.append(d["id"])
    assert dt < 3, f"slow: {dt}"
    time.sleep(4)
    meta = db.night_notes_meta.find_one({"key": "alert"})
    assert meta and abs(time.time() - meta["at"]) < 60
    doc = db.night_notes.find_one({"note_id": d["id"]})
    assert doc["approved"] is False and doc["text"] == "TEST_ quiet <rain> & stars tonight"


# second post within 10 min: still held; throttle keeps meta 'at' unchanged (no 2nd email)
def test_second_post_throttled():
    at1 = db.night_notes_meta.find_one({"key": "alert"})["at"]
    r = requests.post(f"{BASE_URL}/api/notes", json={"text": "TEST_ another soft note"}, timeout=15)
    assert r.status_code == 200 and r.json()["status"] == "held"
    CREATED.append(r.json()["id"])
    time.sleep(3)
    assert db.night_notes_meta.find_one({"key": "alert"})["at"] == at1


# held notes stay hidden publicly
def test_held_not_listed():
    texts = [n["text"] for n in requests.get(f"{BASE_URL}/api/notes", timeout=15).json()]
    assert not any(t.startswith("TEST_") for t in texts)
