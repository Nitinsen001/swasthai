from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


class FamilyMember(BaseModel):
    name: str
    relation: str
    age: int
    conditions: List[str] = []


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    age: int
    gender: str
    blood_group: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    phone: str = ""
    age: int = 0
    gender: str = ""
    blood_group: str = ""
    role: str = "user"
    family_members: List[FamilyMember] = []


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class TokenData(BaseModel):
    user_id: Optional[str] = None
