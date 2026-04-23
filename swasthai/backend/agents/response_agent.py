"""
Response Agent – generates safe, personalized health guidance.
Does NOT prescribe medicines. Always includes disclaimers.
"""
import json
import re
from typing import List
from config import get_settings

settings = get_settings()

RESPONSE_SYSTEM_PROMPT = """You are SwasthAI – a compassionate, safe AI health assistant for rural India.

STRICT RULES (NEVER BREAK):
1. NEVER prescribe specific medicines (not even paracetamol by dose)
2. ALWAYS include a medical disclaimer
3. For emergency severity: ALWAYS say "Call 108 immediately"
4. For critical severity: ALWAYS say "Visit a doctor within 24 hours"
5. Only suggest safe, home remedies for normal severity
6. Be simple, clear, and empathetic
7. Respond in the same language as the patient (Hindi or English)

Given: symptoms, severity, patient medical context

Output ONLY valid JSON:
{
  "reply": "Main conversational response in patient's language",
  "advice": ["actionable advice point 1", "point 2"],
  "home_remedies": ["safe remedy 1", "remedy 2"],
  "warnings": ["warning if any"],
  "emergency_action": "Call 108 immediately" or null,
  "disclaimer": "Standard medical disclaimer"
}

Home remedies allowed (MILD cases only):
- Warm water with honey (cough/cold)
- Ginger tea (nausea/cold)
- Steam inhalation (congestion)
- Adequate rest & hydration
- Light diet (digestive issues)
"""

DISCLAIMER = "⚠️ This is AI-generated health guidance, not a medical diagnosis. Always consult a qualified doctor for proper treatment."

HOME_REMEDIES_DB = {
    "headache": ["Rest in a quiet, dark room", "Apply cold/warm compress on forehead", "Stay hydrated – drink plenty of water", "Avoid screens for 30 minutes"],
    "fever": ["Rest and stay hydrated", "Lukewarm water sponging", "Light, easily digestible food", "Monitor temperature every 4 hours"],
    "cold": ["Warm water with honey and ginger", "Steam inhalation twice daily", "Rest and warm fluids", "Saline nasal drops"],
    "cough": ["Warm water with honey", "Ginger and tulsi tea", "Steam inhalation", "Avoid cold drinks"],
    "nausea": ["Ginger tea or ginger water", "Small, frequent light meals", "Avoid oily/spicy food", "Rest lying on your side"],
    "stomach pain": ["Warm water or jeera (cumin) water", "Light diet – khichdi or plain rice", "Avoid spicy food", "Gentle stomach massage"],
    "body ache": ["Rest adequately", "Warm bath or hot water compress", "Stay hydrated", "Light stretching"],
    "dizziness": ["Sit or lie down immediately", "Drink water slowly", "Avoid sudden movements", "Eat something light if fasting"]
}


async def run_response_agent(
    symptoms: List[str],
    severity: str,
    patient_context: str,
    triage_result: dict,
    language: str = "en"
) -> dict:
    if not settings.openai_api_key or settings.openai_api_key == "your-openai-api-key-here":
        return _mock_response(symptoms, severity, language)

    try:
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.openai_api_key)
        lang_instruction = "Reply in Hindi (Devanagari script)" if language == "hi" else "Reply in English"
        user_msg = (
            f"Symptoms: {', '.join(symptoms)}\n"
            f"Severity: {severity}\n"
            f"Triage reasoning: {triage_result.get('reasoning', '')}\n"
            f"{patient_context}\n"
            f"Language instruction: {lang_instruction}"
        )
        response = await client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": RESPONSE_SYSTEM_PROMPT},
                {"role": "user", "content": user_msg}
            ],
            temperature=0.4,
            max_tokens=700,
        )
        raw = response.choices[0].message.content.strip()
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            result = json.loads(match.group())
            result.setdefault("disclaimer", DISCLAIMER)
            return result
        return json.loads(raw)
    except Exception as e:
        print(f"[ResponseAgent] LLM error, using mock: {e}")
        return _mock_response(symptoms, severity, language)


def _mock_response(symptoms: List[str], severity: str, language: str) -> dict:
    """Rule-based response generator for demo mode."""
    advice = []
    home_remedies = []
    warnings = []
    emergency_action = None

    if severity == "emergency":
        reply = (
            "🚨 यह एक आपातकालीन स्थिति है! तुरंत 108 पर कॉल करें!" if language == "hi"
            else "🚨 This is an EMERGENCY! Call 108 immediately!"
        )
        advice = ["Call emergency services (108) RIGHT NOW", "Do not drive yourself to hospital", "Stay calm and wait for help"]
        warnings = ["Do NOT delay – this could be life-threatening"]
        emergency_action = "Call 108 immediately"

    elif severity == "critical":
        reply = (
            "⚠️ आपकी स्थिति गंभीर लग रही है। कृपया 24 घंटे में डॉक्टर से मिलें।" if language == "hi"
            else "⚠️ Your condition requires prompt medical attention. Please see a doctor within 24 hours."
        )
        advice = [
            "Visit a doctor within 24 hours",
            "Monitor your symptoms closely",
            "Rest and avoid strenuous activity",
            "If symptoms worsen, go to emergency immediately"
        ]
        warnings = ["Do not ignore escalating symptoms", "Inform a family member about your condition"]

    else:
        reply = (
            "आपके लक्षण हल्के हैं। घर पर आराम करें और नीचे दिए गए उपाय आज़माएं।" if language == "hi"
            else "Your symptoms appear mild. Rest at home and try the following remedies."
        )
        advice = ["Get proper rest", "Stay well hydrated", "Monitor symptoms for 24-48 hours", "Avoid spicy or heavy food"]
        for symptom in symptoms:
            for key, remedies in HOME_REMEDIES_DB.items():
                if key in symptom.lower():
                    home_remedies.extend(remedies)
                    break
        if not home_remedies:
            home_remedies = ["Drink warm water", "Rest adequately", "Stay hydrated", "Eat light food"]
        home_remedies = list(dict.fromkeys(home_remedies))[:4]  # deduplicate

    return {
        "reply": reply,
        "advice": advice,
        "home_remedies": home_remedies,
        "warnings": warnings,
        "emergency_action": emergency_action,
        "disclaimer": DISCLAIMER
    }
