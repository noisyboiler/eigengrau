import os
import re
import time
import uuid
from datetime import datetime, timezone

from html import escape

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from auth import User, current_user
from db import db
from mailer import EMAIL_FROM_NAME, send_email

# Round 211: anonymous one-line night notes that drift through Eigengrau
notes_router = APIRouter(prefix="/api/notes")
OWNER_EMAIL = os.environ["NOTES_OWNER_EMAIL"].lower()

LINK = re.compile(r"(https?://|www\.|\b[\w-]+\.(com|net|org|co|uk|io|ly|me|app|xyz|info|biz|gg|tv|site|online|ru|de)\b)", re.I)
EMAIL = re.compile(r"[\w.+-]+\s*(@|\(at\)|\[at\])\s*[\w-]+\s*(\.|\(dot\)|\[dot\])\s*\w+", re.I)
PHONE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
ABUSE = {"fck", "fuk", "fuck", "fucking", "fucker", "shit", "cunt", "bitch", "bastard", "dick", "cock", "pussy", "slut", "whore", "wanker", "twat",
         "nigger", "nigga", "faggot", "fag", "retard", "spastic", "paki", "kike", "chink", "tranny", "rape", "rapist", "nazi", "kys"}
HARM = re.compile(
    r"\b(kill(ing)?\s+my\s*self|end(ing)?\s+(my\s+(own\s+)?life|it\s+all)|suicid\w*|want(ed|ing)?\s+to\s+die|wanna\s+die|better\s+off\s+dead|"
    r"self[\s-]*harm\w*|hurt(ing)?\s+my\s*self|cut(ting)?\s+my\s*self|no\s+reason\s+to\s+live|don'?t\s+want\s+to\s+(be\s+here|live|wake\s+up)|"
    r"take\s+my\s+(own\s+)?life|overdos\w*)\b", re.I)
LEET = [str.maketrans("013457@$!", "oleastasi"), str.maketrans("013457@$!", "oieastasi")]
RATE = {}


class NoteIn(BaseModel):
    text: str = Field(min_length=1, max_length=140)


class Note(BaseModel):
    id: str
    text: str
    approved: bool = True


def check(text: str):
    low = re.sub(r"(?<=\w)[*.\s](?=\w\b|\w[*.\s])", "", text.lower()) + " " + text.lower().replace("*", "u")
    words = {w for m in LEET for w in re.findall(r"[a-z]+", low.translate(m))} | set(re.findall(r"[a-z]+", low))
    if LINK.search(text) or EMAIL.search(text):
        return "links and email addresses cannot be shared here"
    if any(sum(c.isdigit() for c in m.group()) >= 10 for m in PHONE.finditer(text)):
        return "phone numbers cannot be shared here"
    if words & ABUSE:
        return "please keep it kind; some words cannot be shared here"
    return None


def client_ip(request: Request) -> str:
    # the ingress appends the address it saw last, so that hop cannot be spoofed by the visitor
    return (request.headers.get("x-forwarded-for") or request.client.host or "").split(",")[-1].strip()


@notes_router.get("", response_model=list[Note])
async def list_notes():
    # Round 217: only approved notes drift; notes from before approval existed count as approved
    docs = await db.night_notes.find({"approved": {"$ne": False}}, {"_id": 0, "note_id": 1, "text": 1}).sort("created_at", -1).to_list(60)
    return [Note(id=d["note_id"], text=d["text"]) for d in docs]


ALERT_GAP = 600


# Round 220: tell the owner a note is waiting; at most one email every 10 minutes
async def alert_owner():
    now = time.time()
    # claim the 10-minute window atomically so two notes at once send one email
    await db.night_notes_meta.update_one({"key": "alert"}, {"$setOnInsert": {"at": 0}}, upsert=True)
    claimed = await db.night_notes_meta.find_one_and_update({"key": "alert", "at": {"$lt": now - ALERT_GAP}}, {"$set": {"at": now}})
    if not claimed:
        return
    waiting = await db.night_notes.find({"approved": False}, {"_id": 0, "text": 1}).sort("created_at", -1).to_list(5)
    count = await db.night_notes.count_documents({"approved": False})
    if not count:
        return
    items = "".join(f'<li style="margin:0 0 8px">{escape(d["text"])}</li>' for d in waiting)
    html = ('<table role="presentation" width="100%"><tr><td style="padding:24px;font-family:Georgia,serif;color:#222">'
            f'<p style="font-size:16px">{count} night note{"s" if count != 1 else ""} waiting for your approval.</p>'
            f'<ul style="padding-left:18px;font-style:italic">{items}</ul>'
            '<p>Open the site, sign in, then go to more &rarr; night notes to approve or remove them.</p>'
            f'<p style="font-size:12px;color:#888">Sent by {escape(EMAIL_FROM_NAME)} to the site owner. '
            'We never ask for your password or card details by email.</p></td></tr></table>')
    await send_email(to=OWNER_EMAIL, subject=f"{EMAIL_FROM_NAME}: a night note is waiting", html=html)


@notes_router.post("")
async def add_note(body: NoteIn, request: Request, tasks: BackgroundTasks):
    text = " ".join(body.text.split())
    if len(text) < 2:
        raise HTTPException(422, "write a few words first")
    if HARM.search(text):
        return {"status": "support"}
    reason = check(text)
    if reason:
        return {"status": "blocked", "reason": reason}
    ip = client_ip(request)
    now = time.time()
    for k in [k for k, v in RATE.items() if now - v[-1] > 3600]:
        RATE.pop(k)
    recent = [t for t in RATE.get(ip, []) if now - t < 3600]
    if len(recent) >= 5:
        return {"status": "blocked", "reason": "that's a lot of notes for one night; try again later"}
    RATE[ip] = recent + [now]
    note_id = uuid.uuid4().hex
    await db.night_notes.insert_one({"note_id": note_id, "text": text, "approved": False, "created_at": datetime.now(timezone.utc).isoformat()})
    tasks.add_task(alert_owner)
    return {"status": "held", "id": note_id}


async def owner(user: User = Depends(current_user)) -> User:
    if user.email.lower() != OWNER_EMAIL:
        raise HTTPException(403, "owner only")
    return user


@notes_router.get("/manage", response_model=list[Note])
async def manage_notes(_: User = Depends(owner)):
    docs = await db.night_notes.find({}, {"_id": 0, "note_id": 1, "text": 1, "approved": 1}).sort("created_at", -1).to_list(1000)
    notes = [Note(id=d["note_id"], text=d["text"], approved=d.get("approved") is not False) for d in docs]
    return sorted(notes, key=lambda n: n.approved)


@notes_router.post("/{note_id}/approve")
async def approve_note(note_id: str, _: User = Depends(owner)):
    res = await db.night_notes.update_one({"note_id": note_id}, {"$set": {"approved": True}})
    if not res.matched_count:
        raise HTTPException(404, "note not found")
    return {"approved": note_id}


@notes_router.delete("/{note_id}")
async def remove_note(note_id: str, _: User = Depends(owner)):
    res = await db.night_notes.delete_one({"note_id": note_id})
    if not res.deleted_count:
        raise HTTPException(404, "note not found")
    return {"removed": note_id}
