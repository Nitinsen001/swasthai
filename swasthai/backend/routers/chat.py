"""
Chat router – orchestrates the multi-agent AI pipeline.
Flow: Input → Diagnosis Agent → Context Engine → Triage Agent → Response Agent → Log → Return
"""
from fastapi import APIRouter, Depends
from models.health import ChatRequest, ChatResponse
from database import chat_logs_collection
from auth import get_current_user
from agents.diagnosis_agent import run_diagnosis_agent
from agents.triage_agent import run_triage_agent
from agents.response_agent import run_response_agent
from agents.context_engine import build_patient_context
from datetime import datetime, timezone

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/ask", response_model=ChatResponse)
async def ask(payload: ChatRequest, current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])

    # Step 1: Diagnosis Agent – extract symptoms
    diagnosis = await run_diagnosis_agent(payload.message)
    symptoms = diagnosis.get("symptoms", ["general discomfort"])

    # Step 2: Context Engine – fetch patient history
    patient_context = await build_patient_context(user_id, payload.member_name)

    # Step 3: Triage Agent – classify severity
    triage = await run_triage_agent(symptoms, patient_context)
    severity = triage.get("severity", "normal")

    # Step 4: Response Agent – generate guidance
    response = await run_response_agent(
        symptoms=symptoms,
        severity=severity,
        patient_context=patient_context,
        triage_result=triage,
        language=payload.language
    )

    # Step 5: Log to MongoDB
    log_entry = {
        "user_id": user_id,
        "message": payload.message,
        "symptoms": symptoms,
        "severity": severity,
        "response": response,
        "timestamp": datetime.now(timezone.utc)
    }
    await chat_logs_collection.insert_one(log_entry)

    return ChatResponse(
        reply=response.get("reply", ""),
        severity=severity,
        symptoms=symptoms,
        advice=response.get("advice", []),
        home_remedies=response.get("home_remedies", []),
        warnings=response.get("warnings", []),
        emergency_action=response.get("emergency_action"),
        disclaimer=response.get("disclaimer", "")
    )


@router.get("/history")
async def get_history(limit: int = 20, current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    cursor = chat_logs_collection.find({"user_id": user_id}).sort("timestamp", -1).limit(limit)
    logs = await cursor.to_list(length=limit)
    for log in logs:
        log["id"] = str(log["_id"])
        del log["_id"]
    return {"history": logs}


@router.delete("/history")
async def clear_history(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    await chat_logs_collection.delete_many({"user_id": user_id})
    return {"message": "Chat history cleared"}
