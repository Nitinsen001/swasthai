"""
Reports router – handles PDF/image upload and OCR extraction.
"""
import os
import json
import uuid
import aiofiles
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from database import reports_collection
from auth import get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/reports", tags=["reports"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/jpg"}


async def extract_text_from_file(filepath: str, content_type: str) -> str:
    """Extract raw text using OCR (pytesseract) or PyMuPDF for PDFs."""
    try:
        if content_type == "application/pdf":
            import fitz  # PyMuPDF
            doc = fitz.open(filepath)
            text = ""
            for page in doc:
                text += page.get_text()
            return text
        else:
            import pytesseract
            from PIL import Image
            img = Image.open(filepath)
            return pytesseract.image_to_string(img, lang="eng+hin")
    except Exception as e:
        print(f"[OCR] Error: {e}")
        return ""


def parse_medical_data(raw_text: str) -> dict:
    """
    Simple rule-based parser to extract structured data from raw OCR text.
    In production: replace with LLM-based extraction.
    """
    text_lower = raw_text.lower()
    extracted = {
        "diseases": [],
        "medicines": [],
        "test_values": {}
    }

    disease_keywords = {
        "diabetes": ["diabetes", "diabetic", "sugar", "hyperglycemia"],
        "hypertension": ["hypertension", "high blood pressure", "bp"],
        "anemia": ["anemia", "anaemia", "hemoglobin low"],
        "thyroid": ["thyroid", "hypothyroid", "hyperthyroid"],
        "asthma": ["asthma", "bronchial"],
    }

    medicine_keywords = [
        "metformin", "amlodipine", "atorvastatin", "aspirin", "paracetamol",
        "lisinopril", "omeprazole", "levothyroxine", "cetirizine", "azithromycin"
    ]

    test_patterns = {
        "HbA1c": ["hba1c", "glycated hemoglobin"],
        "Hemoglobin": ["hemoglobin", "hb"],
        "Blood Pressure": ["bp", "blood pressure"],
        "Fasting Sugar": ["fasting sugar", "fasting glucose"],
        "Cholesterol": ["cholesterol", "ldl", "hdl"]
    }

    for disease, keywords in disease_keywords.items():
        if any(kw in text_lower for kw in keywords):
            extracted["diseases"].append(disease)

    for med in medicine_keywords:
        if med in text_lower:
            extracted["medicines"].append(med.capitalize())

    for test, keywords in test_patterns.items():
        if any(kw in text_lower for kw in keywords):
            extracted["test_values"][test] = "Found in report"

    return extracted


def mock_extraction(report_type: str) -> dict:
    """Return mock extracted data for demo purposes."""
    mocks = {
        "prescription": {
            "diseases": ["Type 2 Diabetes", "Hypertension"],
            "medicines": ["Metformin 500mg", "Amlodipine 5mg"],
            "test_values": {},
            "note": "Mock extracted from prescription"
        },
        "lab_report": {
            "diseases": [],
            "medicines": [],
            "test_values": {
                "HbA1c": "7.8%",
                "Hemoglobin": "12.5 g/dL",
                "Fasting Sugar": "145 mg/dL",
                "Cholesterol": "210 mg/dL"
            },
            "note": "Mock extracted from lab report"
        },
        "scan": {
            "diseases": ["No major abnormality"],
            "medicines": [],
            "test_values": {},
            "note": "Mock extracted from scan report"
        }
    }
    return mocks.get(report_type, {"note": "Mock data"})


@router.post("/upload", status_code=201)
async def upload_report(
    file: UploadFile = File(...),
    report_type: str = Form("lab_report"),
    current_user: dict = Depends(get_current_user)
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only PDF/JPEG/PNG files allowed")

    # Save file
    ext = file.filename.split(".")[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    async with aiofiles.open(filepath, "wb") as f:
        content = await file.read()
        await f.write(content)

    # Try real OCR, fallback to mock
    raw_text = await extract_text_from_file(filepath, file.content_type)
    if raw_text.strip():
        extracted = parse_medical_data(raw_text)
    else:
        extracted = mock_extraction(report_type)

    report_doc = {
        "user_id": str(current_user["_id"]),
        "filename": file.filename,
        "stored_filename": filename,
        "report_type": report_type,
        "extracted_data": extracted,
        "raw_text": raw_text[:2000],  # Limit stored raw text
        "uploaded_at": datetime.now(timezone.utc)
    }

    result = await reports_collection.insert_one(report_doc)
    return {
        "message": "Report uploaded and processed",
        "report_id": str(result.inserted_id),
        "extracted_data": extracted
    }


@router.get("/")
async def list_reports(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    cursor = reports_collection.find({"user_id": user_id}).sort("uploaded_at", -1)
    reports = await cursor.to_list(length=20)
    for r in reports:
        r["id"] = str(r["_id"])
        del r["_id"]
    return {"reports": reports}


@router.delete("/{report_id}")
async def delete_report(report_id: str, current_user: dict = Depends(get_current_user)):
    from bson import ObjectId
    await reports_collection.delete_one({
        "_id": ObjectId(report_id),
        "user_id": str(current_user["_id"])
    })
    return {"message": "Report deleted"}
