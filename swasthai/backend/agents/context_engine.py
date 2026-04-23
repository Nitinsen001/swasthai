"""
Context Engine – fetches patient medical history and injects it into AI prompts.
"""
from typing import Optional, Dict, Any
from database import health_records_collection, reports_collection


async def build_patient_context(user_id: str, member_name: Optional[str] = None) -> str:
    """
    Build a rich textual context string from the patient's stored medical history.
    This is injected into every AI agent call.
    """
    record = await health_records_collection.find_one({"user_id": user_id})

    if not record:
        return "No prior medical records found for this patient."

    conditions = ", ".join(record.get("conditions", [])) or "None"
    allergies = ", ".join(record.get("allergies", [])) or "None"
    meds = record.get("current_medications", [])
    medications = (
        ", ".join([f"{m['name']} {m['dose']} ({m['frequency']})" for m in meds])
        if meds else "None"
    )
    surgeries = ", ".join(record.get("past_surgeries", [])) or "None"
    family_hx = ", ".join(record.get("family_history", [])) or "None"

    # Pull recent reports
    report_cursor = reports_collection.find({"user_id": user_id}).sort("uploaded_at", -1).limit(3)
    reports = await report_cursor.to_list(length=3)
    report_summary = ""
    for r in reports:
        ext = r.get("extracted_data", {})
        report_summary += f"\n  - [{r.get('report_type', 'report')}] {r.get('filename', '')} → {ext}"

    context = f"""
PATIENT MEDICAL CONTEXT:
- Known Conditions: {conditions}
- Allergies: {allergies}
- Current Medications: {medications}
- Past Surgeries: {surgeries}
- Family History: {family_hx}
- Recent Reports: {report_summary if report_summary else 'None'}
""".strip()

    if member_name:
        context = f"[Query is for family member: {member_name}]\n" + context

    return context


def format_history_for_prompt(history: list) -> str:
    """Convert last N chat messages to a readable conversation string."""
    lines = []
    for msg in history[-6:]:  # last 3 exchanges
        role = "User" if msg["role"] == "user" else "SwasthAI"
        lines.append(f"{role}: {msg['content']}")
    return "\n".join(lines) if lines else "No prior conversation."
