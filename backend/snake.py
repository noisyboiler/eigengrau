from fastapi import APIRouter
from pydantic import BaseModel, Field, StrictInt
from db import db

snake_router = APIRouter(prefix="/api/snake")
MAX_LENGTH = 20000


class RecordIn(BaseModel):
    length: StrictInt = Field(ge=1, le=MAX_LENGTH)


@snake_router.get("/record")
async def get_record():
    doc = await db.snake_record.find_one({"_id": "global"}, {"_id": 0, "length": 1})
    return {"length": (doc or {}).get("length", 0)}


@snake_router.post("/record")
async def post_record(body: RecordIn):
    await db.snake_record.update_one({"_id": "global"}, {"$max": {"length": body.length}}, upsert=True)
    doc = await db.snake_record.find_one({"_id": "global"}, {"_id": 0, "length": 1})
    return {"length": doc["length"]}
