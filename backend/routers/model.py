import io
import uuid

import joblib
import pandas as pd
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from services.bias_engine import BiasEngine
from utils.auth import verify_firebase_token

router = APIRouter()
bias_engine = BiasEngine()


@router.post("/audit-with-predictions")
async def audit_with_predictions(
    file: UploadFile = File(...),
    model_file: UploadFile = File(...),
    protected_attributes: str = Form(...),
    label_column: str = Form(...),
    favorable_label: str = Form("1"),
    user=Depends(verify_firebase_token),
):
    """
    Upload CSV + sklearn pickle/joblib model; runs predict and model-level fairness audit.
    Expects model.predict_proba or predict; features = all columns except label.
    """
    import json

    df = pd.read_csv(io.BytesIO(await file.read()))
    raw_model = await model_file.read()
    try:
        model = joblib.load(io.BytesIO(raw_model))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not load model: {e}") from e

    attrs = json.loads(protected_attributes)
    fav = int(favorable_label)
    missing = [c for c in attrs + [label_column] if c not in df.columns]
    if missing:
        raise HTTPException(status_code=400, detail=f"Columns not found: {missing}")

    X = df.drop(columns=[label_column])
    y_true = df[label_column]
    try:
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(X)
            if proba.ndim == 2 and proba.shape[1] >= 2:
                y_pred = (proba[:, 1] >= 0.5).astype(int)
            else:
                y_pred = model.predict(X)
        else:
            y_pred = model.predict(X)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Prediction failed: {e}") from e

    y_pred_s = pd.Series(y_pred, index=df.index)
    results = bias_engine.audit_model(df, y_true, y_pred_s, attrs, favorable_label=fav)
    score = bias_engine.compute_overall_fairness_score({"per_attribute": results["per_attribute"]})
    return {"audit_results": results, "fairness_score": score}
