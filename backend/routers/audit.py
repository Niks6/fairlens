import asyncio
import io
import json
import os
import uuid
from datetime import datetime, timezone

import pandas as pd
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from services.bias_engine import BiasEngine
from services.firestore_service import FirestoreService
from services.gcs_service import GCSService
from services.gemini_service import GeminiService
from utils.auth import verify_firebase_token

router = APIRouter()
bias_engine = BiasEngine()
gemini = GeminiService()
firestore = FirestoreService()
gcs = GCSService()


@router.post("/start")
async def start_audit(
    file: UploadFile = File(...),
    protected_attributes: str = Form(...),
    label_column: str = Form(...),
    favorable_label: str = Form("1"),
    use_case: str = Form("other"),
    organization_name: str = Form("Your Organization"),
    proxy_threshold: str = Form("0.5"),
    user=Depends(verify_firebase_token),
):
    contents = await file.read()
    max_mb = int(os.getenv("MAX_UPLOAD_MB", "50"))
    if len(contents) > max_mb * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {max_mb}MB. Use /dataset/upload-large for large files.",
        )

    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {e}") from e

    protected_attrs = json.loads(protected_attributes)
    fav_label = int(favorable_label)
    try:
        pthresh = float(proxy_threshold)
    except ValueError:
        pthresh = 0.5
    pthresh = max(0.0, min(1.0, pthresh))

    missing = [c for c in protected_attrs + [label_column] if c not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Columns not found: {missing}")

    audit_results = bias_engine.audit_dataset(
        df, protected_attrs, label_column, fav_label, proxy_threshold=pthresh
    )
    fairness_score = bias_engine.compute_overall_fairness_score(audit_results)

    if os.getenv("GEMINI_DELAY_SECONDS"):
        await asyncio.sleep(float(os.getenv("GEMINI_DELAY_SECONDS", "0")))

    report = gemini.generate_bias_report(
        audit_results, use_case, organization_name, fairness_score
    )

    audit_id = str(uuid.uuid4())
    audit_doc = {
        "id": audit_id,
        "user_id": user["uid"],
        "organization": organization_name,
        "use_case": use_case,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "fairness_score": fairness_score,
        "protected_attributes": protected_attrs,
        "label_column": label_column,
        "dataset_rows": len(df),
        "audit_results": audit_results,
        "gemini_report": report,
        "status": "complete",
        "fixes": [],
    }
    await firestore.save_audit(audit_id, audit_doc)

    gcs_path = f"audits/{user['uid']}/{audit_id}/dataset.csv"
    await gcs.upload_bytes(contents, gcs_path)

    return {
        "audit_id": audit_id,
        "fairness_score": fairness_score,
        "audit_results": audit_results,
        "gemini_report": report,
    }


@router.get("/list/all")
async def list_audits(user=Depends(verify_firebase_token)):
    return await firestore.list_audits(user["uid"])


@router.get("/{audit_id}")
async def get_audit(audit_id: str, user=Depends(verify_firebase_token)):
    doc = await firestore.get_audit(audit_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Audit not found")
    if doc["user_id"] != user["uid"]:
        raise HTTPException(status_code=403, detail="Forbidden")
    return doc
