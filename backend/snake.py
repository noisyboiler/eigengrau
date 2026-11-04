import re
import secrets
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, StrictInt, StrictStr
from db import db

snake_router = APIRouter(prefix="/api/snake")
MAX_LENGTH = 20000
NAME_MAX = 12
RUDE = ["fuck", "shit", "bitch", "pussy", "wank", "slut", "whore", "nigg", "faggot",
        "retard", "bastard", "arsehole", "asshole", "penis", "vagina", "porn", "nazi", "hitler", "rapist", "bollock"]
RUDE_WORDS = {"cunt", "cunts", "dick", "dicks", "cock", "cocks", "sex", "sexy", "fag", "fags", "rape", "piss", "twat", "arse", "prick", "tit", "tits", "cum"}
LEET = str.maketrans("013457@$!", "oieastasi")
JOINED = ["cunt", "dick", "cock", "sex", "twat", "piss", "fag", "prick", "rape", "arse", "tits", "cum"]
SAFE = ["middlesex", "essex", "sussex", "wessex", "sextant", "sextet", "peacock", "hitchcock", "woodcock", "cockpit", "cocktail", "hancock",
        "babcock", "shuttlecock", "cockatoo", "cockatiel", "cockney", "dickens", "dickinson", "dickson", "benedick", "scunthorpe",
        "grape", "drape", "scrape", "therapist", "rapeseed", "parse", "arsenal", "harsh", "marsh", "cucumber", "cumbria", "document",
        "circum", "accumul", "scum", "cumin", "prickly", "titsworth", "fagan", "fagin", "pissarro",
        "sexton", "cumberland", "cumulus", "acumen", "trapeze", "parapet", "marseille", "arsene", "cockburn", "dickie"]


class RecordIn(BaseModel):
    length: StrictInt = Field(ge=1, le=MAX_LENGTH)
    token: StrictStr | None = Field(default=None, max_length=64)


class NameIn(BaseModel):
    token: StrictStr = Field(min_length=10, max_length=64)
    name: StrictStr = Field(min_length=1, max_length=40)


def is_rude(name: str) -> bool:
    plain = name.lower().translate(LEET)
    squashed = re.sub(r"[^a-z]", "", plain)
    words = set(re.split(r"[^a-z]+", plain))
    if any(w in squashed for w in RUDE) or words & RUDE_WORDS or squashed in RUDE_WORDS:
        return True
    for safe in SAFE:
        squashed = squashed.replace(safe, "")
    return any(w in squashed for w in JOINED)


async def current():
    doc = await db.snake_record.find_one({"_id": "global"}, {"_id": 0, "length": 1, "name": 1}) or {}
    return {"length": doc.get("length", 0), "name": doc.get("name", "")}


@snake_router.get("/record")
async def get_record():
    return await current()


@snake_router.post("/record")
async def post_record(body: RecordIn):
    if body.token:
        res = await db.snake_record.update_one(
            {"_id": "global", "token": body.token, "length": {"$lt": body.length}}, {"$set": {"length": body.length}})
        if res.matched_count:
            return {**(await current()), "token": body.token}
    token = secrets.token_urlsafe(16)
    res = await db.snake_record.update_one(
        {"_id": "global", "length": {"$lt": body.length}},
        {"$set": {"length": body.length, "name": "", "token": token}},
    )
    if res.matched_count == 0:
        try:
            await db.snake_record.insert_one({"_id": "global", "length": body.length, "name": "", "token": token})
        except Exception:
            return await current()
    return {**(await current()), "token": token}


@snake_router.post("/name")
async def post_name(body: NameIn):
    name = re.sub(r"\s+", " ", body.name).strip()
    if not name or len(name) > NAME_MAX or not re.fullmatch(r"[A-Za-z0-9 _.\-]+", name):
        raise HTTPException(400, f"Up to {NAME_MAX} letters or numbers")
    if is_rude(name):
        raise HTTPException(400, "Please pick a kinder name")
    res = await db.snake_record.update_one({"_id": "global", "token": body.token}, {"$set": {"name": name}})
    if res.matched_count == 0:
        raise HTTPException(403, "Someone has beaten this record")
    return await current()
