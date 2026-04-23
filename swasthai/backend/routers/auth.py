from fastapi import APIRouter, HTTPException, status, Depends
from models.user import UserCreate, UserLogin, Token, UserOut
from database import users_collection
from auth import hash_password, verify_password, create_access_token, get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/auth", tags=["auth"])


def serialize_user(user: dict) -> UserOut:
    return UserOut(
        id=str(user["_id"]),
        name=user["name"],
        email=user["email"],
        phone=user.get("phone", ""),
        age=user.get("age", 0),
        gender=user.get("gender", ""),
        blood_group=user.get("blood_group", ""),
        role=user.get("role", "user"),
        family_members=user.get("family_members", [])
    )


@router.post("/signup", response_model=Token, status_code=201)
async def signup(payload: UserCreate):
    existing = await users_collection.find_one({"email": payload.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "password": hash_password(payload.password),
        "phone": payload.phone,
        "age": payload.age,
        "gender": payload.gender,
        "blood_group": payload.blood_group,
        "role": "user",
        "family_members": [],
        "created_at": datetime.now(timezone.utc)
    }
    result = await users_collection.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id

    token = create_access_token({"sub": str(result.inserted_id)})
    return Token(access_token=token, token_type="bearer", user=serialize_user(user_doc))


@router.post("/login", response_model=Token)
async def login(payload: UserLogin):
    user = await users_collection.find_one({"email": payload.email})
    if not user or not verify_password(payload.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user["_id"])})
    return Token(access_token=token, token_type="bearer", user=serialize_user(user))


@router.get("/me", response_model=UserOut)
async def get_me(current_user: dict = Depends(get_current_user)):
    return serialize_user(current_user)
