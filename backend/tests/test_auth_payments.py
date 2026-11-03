# Round 17: Emergent Google auth + Stripe 50p donation unlock (memory + acid)
import os
import pytest
import requests
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv("/app/frontend/.env")
load_dotenv("/app/backend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
mdb = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
LOCKED = {"Authorization": "Bearer test_session_locked"}
UNLOCKED = {"Authorization": "Bearer test_session_unlocked"}


@pytest.fixture(scope="module")
def checkout():
    r = requests.post(f"{BASE_URL}/api/payments/checkout", headers=LOCKED,
                      json={"origin_url": BASE_URL, "amount": 0.01, "price": 1})
    assert r.status_code == 200, r.text
    return r.json()


# --- auth ---
class TestAuth:
    def test_me_no_session(self):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_invalid_token(self):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": "Bearer nope"})
        assert r.status_code == 401

    def test_me_locked(self):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers=LOCKED)
        assert r.status_code == 200
        d = r.json()
        assert d["user_id"] == "user_test_locked"
        assert d["email"] == "locked.user@example.com"
        assert d["unlocked"] is False
        assert set(d) >= {"user_id", "email", "name", "picture", "unlocked"}
        assert "_id" not in d

    def test_me_unlocked(self):
        d = requests.get(f"{BASE_URL}/api/auth/me", headers=UNLOCKED).json()
        assert d["user_id"] == "user_test_unlocked" and d["unlocked"] is True

    def test_me_cookie(self):
        r = requests.get(f"{BASE_URL}/api/auth/me", cookies={"session_token": "test_session_locked"})
        assert r.status_code == 200 and r.json()["user_id"] == "user_test_locked"

    def test_logout_clears_cookie(self):
        # use a throwaway session so the seeded ones stay valid
        from datetime import datetime, timedelta, timezone
        mdb.user_sessions.insert_one({"session_token": "TEST_tmp_sess", "user_id": "user_test_locked",
                                      "expires_at": datetime.now(timezone.utc) + timedelta(days=1)})
        r = requests.post(f"{BASE_URL}/api/auth/logout", cookies={"session_token": "TEST_tmp_sess"})
        assert r.status_code == 200 and r.json() == {"ok": True}
        sc = r.headers.get("set-cookie", "")
        assert "session_token=" in sc and ("Max-Age=0" in sc or "expires=" in sc.lower())
        assert mdb.user_sessions.find_one({"session_token": "TEST_tmp_sess"}) is None
        assert requests.get(f"{BASE_URL}/api/auth/me", cookies={"session_token": "TEST_tmp_sess"}).status_code == 401

    def test_session_bad_id(self):
        r = requests.post(f"{BASE_URL}/api/auth/session", json={"session_id": "bogus"})
        assert r.status_code == 401


# --- payments ---
class TestPayments:
    def test_checkout_no_auth(self):
        r = requests.post(f"{BASE_URL}/api/payments/checkout", json={"origin_url": BASE_URL})
        assert r.status_code == 401

    def test_checkout_locked(self, checkout):
        assert checkout["checkout_url"].startswith("https://checkout.stripe.com")
        assert checkout["session_id"].startswith("cs_test_")

    def test_checkout_amount_fixed(self, checkout):
        tx = mdb.payment_transactions.find_one({"session_id": checkout["session_id"]})
        assert tx is not None
        assert tx["amount"] == 0.5 and tx["currency"] == "gbp"
        assert tx["status"] == "initiated" and tx["payment_status"] == "pending"
        assert tx["user_id"] == "user_test_locked"

    def test_checkout_stripe_amount(self, checkout):
        import stripe
        stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
        s = stripe.checkout.Session.retrieve(checkout["session_id"])
        assert s.amount_subtotal == 50 and s.currency == "gbp"

    def test_checkout_unlocked(self):
        r = requests.post(f"{BASE_URL}/api/payments/checkout", headers=UNLOCKED, json={"origin_url": BASE_URL})
        assert r.status_code == 400 and "Already unlocked" in r.text

    def test_status_pending(self, checkout):
        r = requests.get(f"{BASE_URL}/api/payments/status/{checkout['session_id']}")
        assert r.status_code == 200
        assert r.json()["payment_status"] == "pending"

    def test_status_unknown(self):
        assert requests.get(f"{BASE_URL}/api/payments/status/cs_test_unknown").status_code == 404

    def test_webhook_bad_sig(self):
        r = requests.post(f"{BASE_URL}/api/stripe/webhook", data=b"{}", headers={"stripe-signature": "t=1,v1=bad"})
        assert r.status_code == 400

    def test_webhook_no_sig(self):
        r = requests.post(f"{BASE_URL}/api/stripe/webhook", data=b"{}")
        assert r.status_code == 400
