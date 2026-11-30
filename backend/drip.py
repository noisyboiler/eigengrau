from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from auth import User, current_user
from db import db

# Round 191: each signed-in visitor's own drip sound and cadence
drip_router = APIRouter(prefix="/api/drip")


class DripSettings(BaseModel):
    sound: Literal["tap", "gutter", "cave", "rain"] = "tap"
    interval: float = Field(4.0, ge=0.5, le=20)
    variation: float = Field(0.3, ge=0, le=1)
    volume: float = Field(0.6, ge=0.1, le=1)
    fade_after: Literal[0, 30, 60] = 0


@drip_router.get("", response_model=DripSettings)
async def get_drip(user: User = Depends(current_user)):
    doc = await db.drip_settings.find_one({"user_id": user.user_id}, {"_id": 0, "user_id": 0, "updated_at": 0})
    return DripSettings(**(doc or {}))


@drip_router.put("", response_model=DripSettings)
async def put_drip(body: DripSettings, user: User = Depends(current_user)):
    await db.drip_settings.update_one(
        {"user_id": user.user_id},
        {"$set": {**body.model_dump(), "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    return body
