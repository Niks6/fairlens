import io
import json

import pandas as pd
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from services.bias_engine import BiasEngine
from services.firestore_service import FirestoreService
from services.fix_service import FixService
from services.gemini_service import GeminiService
from utils.auth import verify_firebase_token

router = APIRouter()
bias_engine = BiasEngine()
fix_service = FixService()
gemini = GeminiService()
firestore = FirestoreService()


@router.post("/apply")
async def apply_fix(
    file: UploadFile = File(...),
    protected_attribute: str = Form(...),
    label_column: str = Form(...),
    fix_type: str = Form(...),
    audit_id: str = Form(...),
    user=Depends(verify_firebase_token),
):
    doc = await firestore.get_audit(audit_id)
    if not doc or doc.get("user_id") != user["uid"]:
        raise HTTPException(status_code=404, detail="Audit not found")

    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}") from e

    if fix_type not in ("reweight", "resample"):
        raise HTTPException(status_code=400, detail="fix_type must be reweight or resample")

    result = fix_service.apply_fix_and_measure(
        df, protected_attribute, label_column, fix_type, bias_engine
    )

    explanation = gemini.generate_fix_explanation(fix_type, result["before"], result["after"])
    result["plain_explanation"] = explanation

    await firestore.append_fix(audit_id, result)

    return result


@router.get("/recommendations/{audit_id}")
async def get_fix_recommendations(audit_id: str, user=Depends(verify_firebase_token)):
    doc = await firestore.get_audit(audit_id)
    if not doc or doc.get("user_id") != user["uid"]:
        raise HTTPException(status_code=404, detail="Audit not found")

    return {
        "audit_id": audit_id,
        "recommendations": doc.get("gemini_report", {}).get("recommended_fixes", []),
    }
