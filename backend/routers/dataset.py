import io
import uuid

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from services.gcs_service import GCSService
from utils.auth import verify_firebase_token

router = APIRouter()
gcs = GCSService()


@router.post("/upload-large")
async def upload_large_dataset(
    file: UploadFile = File(...),
    user=Depends(verify_firebase_token),
):
    """
    Stream large CSV to GCS first; client can then trigger BigQuery load or audit by URI.
    """
    contents = await file.read()
    dataset_id = str(uuid.uuid4())
    path = f"datasets/{user['uid']}/{dataset_id}/{file.filename or 'dataset.csv'}"
    uri = await gcs.upload_bytes(contents, path)
    return {"dataset_id": dataset_id, "gcs_uri": uri, "size_bytes": len(contents)}


@router.post("/preview")
async def preview_csv(file: UploadFile = File(...), rows: int = 5, user=Depends(verify_firebase_token)):
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents), nrows=rows)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    return {"columns": list(df.columns), "preview": df.to_dict(orient="records")}
