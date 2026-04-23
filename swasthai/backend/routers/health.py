from fastapi import APIRouter, Depends, Body
from models.health import HealthRecord, HealthRecordOut, Reminder, ReminderOut
from database import health_records_collection, reminders_collection, users_collection
from auth import get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/health", tags=["health"])


def oid(doc: dict) -> dict:
    doc["id"] = str(doc["_id"])
    del doc["_id"]
    return doc


def safe_obj_id(id_str: str):
    try:
        from bson import ObjectId
        return ObjectId(id_str)
    except Exception:
        return id_str


# ─── Health Records ───────────────────────────────────────────────────────────

@router.get("/record")
async def get_health_record(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    record = await health_records_collection.find_one({"user_id": user_id})
    if not record:
        return {"record": None}
    return {"record": oid(record)}


@router.post("/record", status_code=201)
async def create_or_update_health_record(
    payload: HealthRecord,
    current_user: dict = Depends(get_current_user)
):
    user_id = str(current_user["_id"])
    data = payload.model_dump()
    data["user_id"] = user_id
    data["last_updated"] = datetime.now(timezone.utc)

    existing = await health_records_collection.find_one({"user_id": user_id})
    if existing:
        await health_records_collection.update_one(
            {"user_id": user_id}, {"$set": data}
        )
        return {"message": "Health record updated"}
    else:
        await health_records_collection.insert_one(data)
        return {"message": "Health record created"}


# ─── Family Profiles ───────────────────────────────────────────────────────────

@router.post("/family")
async def add_family_member(
    member: dict = Body(...),
    current_user: dict = Depends(get_current_user)
):
    user_id = current_user["_id"]
    await users_collection.update_one(
        {"_id": user_id},
        {"$push": {"family_members": member}}
    )
    return {"message": "Family member added"}


@router.get("/family")
async def get_family_members(current_user: dict = Depends(get_current_user)):
    return {"family_members": current_user.get("family_members", [])}


# ─── Mock Nearby Hospitals ─────────────────────────────────────────────────────

@router.get("/hospitals")
async def nearby_hospitals(lat: float = 28.6, lng: float = 77.2):
    hospitals = [
        {"name": "AIIMS Delhi", "distance": "2.3 km", "phone": "011-26588500", "emergency": True, "lat": 28.5672, "lng": 77.2100},
        {"name": "Safdarjung Hospital", "distance": "3.1 km", "phone": "011-26730000", "emergency": True, "lat": 28.5688, "lng": 77.2065},
        {"name": "Ram Manohar Lohia Hospital", "distance": "4.2 km", "phone": "011-23365525", "emergency": True, "lat": 28.6268, "lng": 77.2115},
        {"name": "Apollo Hospital", "distance": "5.8 km", "phone": "011-26925858", "emergency": False, "lat": 28.5548, "lng": 77.2710},
        {"name": "Fortis Hospital", "distance": "6.5 km", "phone": "0124-4921021", "emergency": True, "lat": 28.4595, "lng": 77.0266},
    ]
    return {"hospitals": hospitals}


# ─── Reminders ─────────────────────────────────────────────────────────────────

@router.get("/reminders")
async def get_reminders(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    cursor = reminders_collection.find({"user_id": user_id}).sort("time", 1)
    reminders = await cursor.to_list(length=50)
    for r in reminders:
        r["id"] = str(r["_id"])
        del r["_id"]
    return {"reminders": reminders}


@router.post("/reminders", status_code=201)
async def create_reminder(payload: Reminder, current_user: dict = Depends(get_current_user)):
    data = payload.model_dump()
    data["user_id"] = str(current_user["_id"])
    result = await reminders_collection.insert_one(data)
    return {"message": "Reminder created", "id": str(result.inserted_id)}


@router.delete("/reminders/{reminder_id}")
async def delete_reminder(reminder_id: str, current_user: dict = Depends(get_current_user)):
    oid_val = safe_obj_id(reminder_id)
    await reminders_collection.delete_one({"_id": oid_val, "user_id": str(current_user["_id"])})
    return {"message": "Reminder deleted"}
