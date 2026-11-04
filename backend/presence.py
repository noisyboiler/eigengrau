from datetime import datetime, timedelta, timezone
from fastapi import APIRouter
from pydantic import BaseModel, Field, StrictStr
from db import db

presence_router = APIRouter(prefix="/api/presence")
WINDOW_S = 50
_indexed = False


class PingIn(BaseModel):
    id: StrictStr = Field(min_length=8, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")


async def ensure_ttl():
    global _indexed
    if not _indexed:
        await db.presence.delete_many({"last_seen": {"$type": "string"}})
        await db.presence.create_index("last_seen", expireAfterSeconds=3600)
        _indexed = True


async def count_now() -> int:
    since = datetime.now(timezone.utc) - timedelta(seconds=WINDOW_S)
    return await db.presence.count_documents({"last_seen": {"$gt": since}})


@presence_router.post("/ping")
async def ping(body: PingIn):
    await ensure_ttl()
    await db.presence.update_one({"_id": body.id}, {"$set": {"last_seen": datetime.now(timezone.utc)}}, upsert=True)
    return {"count": await count_now()}


@presence_router.get("/count")
async def get_count():
    return {"count": await count_now()}
