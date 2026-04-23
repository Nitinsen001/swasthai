from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class Medication(BaseModel):
    name: str
    dose: str = ""
    frequency: str = ""


class HealthRecord(BaseModel):
    user_id: str = ""
    conditions: List[str] = []
    allergies: List[str] = []
    current_medications: List[Medication] = []
    past_surgeries: List[str] = []
    family_history: List[str] = []
    last_updated: Optional[datetime] = None
    extra: Dict[str, Any] = {}


class HealthRecordOut(HealthRecord):
    id: str = ""


class ChatRequest(BaseModel):
    message: str
    language: str = "en"
    member_name: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    severity: str
    symptoms: List[str] = []
    advice: List[str] = []
    home_remedies: List[str] = []
    warnings: List[str] = []
    emergency_action: Optional[str] = None
    disclaimer: str = ""


class Reminder(BaseModel):
    user_id: str = ""
    title: str
    time: str
    type: str = "medication"
    active: bool = True
    days: List[str] = []


class ReminderOut(Reminder):
    id: str = ""
