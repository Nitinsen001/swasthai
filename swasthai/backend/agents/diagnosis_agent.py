"""
Diagnosis Agent – extracts symptoms from raw user input.
Supports Hindi + English text.
"""
import json
import re
from typing import List
from config import get_settings

settings = get_settings()

DIAGNOSIS_SYSTEM_PROMPT = """You are SwasthAI's Diagnosis Agent.
Your ONLY job is to extract symptoms from the patient's input text.
The input may be in Hindi, English, or Hinglish.

Rules:
1. Extract ONLY symptoms (not emotions, not requests)
2. Translate Hindi symptoms to English
3. Normalize language (e.g. "sir dard" → "headache")
4. Return ONLY valid JSON, nothing else

Output format:
{
  "symptoms": ["symptom1", "symptom2", ...],
  "duration_mentioned": "e.g. 2 days or null",
  "input_language": "hindi | english | hinglish"
}
"""


async def run_diagnosis_agent(user_input: str) -> dict:
    """Extract symptoms from user input using LLM or mock fallback."""
    if not settings.openai_api_key or settings.openai_api_key == "your-openai-api-key-here":
        return _mock_diagnosis(user_input)

    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.openai_api_key)
        response = await client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": DIAGNOSIS_SYSTEM_PROMPT},
                {"role": "user", "content": f"Patient input: {user_input}"}
            ],
            temperature=0.1,
            max_tokens=300,
        )
        raw = response.choices[0].message.content.strip()
        # Extract JSON even if there's extra text
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            return json.loads(match.group())
        return json.loads(raw)
    except Exception as e:
        print(f"[DiagnosisAgent] LLM error, using mock: {e}")
        return _mock_diagnosis(user_input)


def _mock_diagnosis(text: str) -> dict:
    """Rule-based symptom extractor for offline/demo mode."""
    text_lower = text.lower()
    symptom_map = {
        "headache": ["headache", "sir dard", "sir me dard", "sar dard", "head pain"],
        "fever": ["fever", "bukhar", "temperature", "garmi lag rahi"],
        "chest pain": ["chest pain", "seene me dard", "chest me dard", "heart pain"],
        "shortness of breath": ["breathless", "saans", "breathing problem", "saans lene me takleef"],
        "nausea": ["nausea", "ulti", "vomit", "ji machal"],
        "dizziness": ["dizzy", "chakkar", "ghabrahat"],
        "high blood pressure": ["bp high", "blood pressure", "bp badh gaya"],
        "stomach pain": ["pet dard", "stomach pain", "abdominal pain", "pait me dard"],
        "body ache": ["body pain", "body ache", "body dard", "badan dard"],
        "cold": ["cold", "nazla", "runny nose", "sardi"],
        "cough": ["cough", "khansi", "khasi"],
        "diabetes symptoms": ["sugar", "diabetes", "blood sugar"]
    }

    found = []
    for symptom, keywords in symptom_map.items():
        if any(kw in text_lower for kw in keywords):
            found.append(symptom)

    # Detect language
    hindi_words = ["dard", "bukhar", "khansi", "saans", "pet", "sir", "nazla"]
    lang = "hindi" if any(w in text_lower for w in hindi_words) else "english"

    return {
        "symptoms": found if found else ["general discomfort"],
        "duration_mentioned": None,
        "input_language": lang
    }
