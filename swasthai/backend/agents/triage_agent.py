"""
Triage Agent – classifies severity of patient condition.
Levels: normal | critical | emergency
"""
import json
import re
from typing import List
from config import get_settings

settings = get_settings()

TRIAGE_SYSTEM_PROMPT = """You are SwasthAI's Triage Agent – a medical severity classifier.

Given:
- Patient symptoms list
- Patient medical history context

Classify the situation as ONE of:
- "normal": Minor, self-limiting symptoms. Safe for home care.
- "critical": Significant symptoms requiring medical attention within 24 hours.
- "emergency": Life-threatening. Patient must call emergency services IMMEDIATELY.

Rules:
- ALWAYS escalate if: chest pain + shortness of breath, unconsciousness, severe bleeding, stroke symptoms
- Consider patient history (e.g., diabetic with high fever = critical)
- Be conservative. When in doubt, escalate.

Output ONLY valid JSON:
{
  "severity": "normal | critical | emergency",
  "reasoning": "brief explanation",
  "risk_factors": ["any relevant conditions from history"]
}
"""

# Rule-based triage for offline mode
EMERGENCY_SYMPTOMS = [
    "chest pain", "shortness of breath", "stroke", "unconscious",
    "severe bleeding", "heart attack", "paralysis", "anaphylaxis"
]

CRITICAL_SYMPTOMS = [
    "high blood pressure", "diabetes symptoms", "fever", "severe headache",
    "persistent vomiting", "difficulty breathing", "confusion"
]


async def run_triage_agent(symptoms: List[str], patient_context: str) -> dict:
    """Classify severity using LLM or rule-based fallback."""
    if not settings.openai_api_key or settings.openai_api_key == "your-openai-api-key-here":
        return _mock_triage(symptoms, patient_context)

    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.openai_api_key)
        user_msg = f"Symptoms: {', '.join(symptoms)}\n\n{patient_context}"
        response = await client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": TRIAGE_SYSTEM_PROMPT},
                {"role": "user", "content": user_msg}
            ],
            temperature=0.1,
            max_tokens=300,
        )
        raw = response.choices[0].message.content.strip()
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
        return json.loads(raw)
    except Exception as e:
        print(f"[TriageAgent] LLM error, using mock: {e}")
        return _mock_triage(symptoms, patient_context)


def _mock_triage(symptoms: List[str], context: str) -> dict:
    """Rule-based triage for demo mode."""
    symptoms_lower = [s.lower() for s in symptoms]
    context_lower = context.lower()

    # Check for emergency
    for s in symptoms_lower:
        for e in EMERGENCY_SYMPTOMS:
            if e in s:
                return {
                    "severity": "emergency",
                    "reasoning": f"Detected emergency symptom: {s}. Immediate medical attention required.",
                    "risk_factors": ["Emergency symptom detected"]
                }

    # Check for critical (also consider patient history)
    has_diabetes = "diabetes" in context_lower or "metformin" in context_lower
    has_bp = "hypertension" in context_lower or "amlodipine" in context_lower

    for s in symptoms_lower:
        for c in CRITICAL_SYMPTOMS:
            if c in s:
                reason = f"Symptom '{s}' requires prompt medical evaluation."
                risk = []
                if has_diabetes:
                    risk.append("Patient has diabetes – higher risk")
                if has_bp:
                    risk.append("Patient has hypertension – monitor closely")
                return {
                    "severity": "critical",
                    "reasoning": reason,
                    "risk_factors": risk
                }

    return {
        "severity": "normal",
        "reasoning": "Symptoms appear mild and manageable at home.",
        "risk_factors": []
    }
