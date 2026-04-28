from fastapi import APIRouter, Body, Depends

from services.gemini_service import GeminiService
from services.vertex_service import VertexService
from utils.auth import verify_firebase_token

router = APIRouter()
gemini = GeminiService()
vertex = VertexService()


@router.post("/check_fairness")
async def check_fairness(
    payload: dict = Body(default_factory=dict),
    user=Depends(verify_firebase_token),
):
    """
    Scheduled fairness drift check placeholder. Pass metric_name, threshold, current_value, use_case.
    """
    metric = payload.get("metric_name", "demographic_parity_ratio")
    threshold = float(payload.get("threshold", 0.8))
    current = float(payload.get("current_value", 1.0))
    use_case = payload.get("use_case", "other")
    alert = gemini.generate_monitoring_alert(metric, threshold, current, use_case)
    return {"alert": alert, "drift_detected": current < threshold}


@router.post("/vertex_monitor_request")
async def vertex_monitor_request(
    payload: dict = Body(default_factory=dict), user=Depends(verify_firebase_token)
):
    name = vertex.create_monitoring_job(
        payload.get("endpoint_name", ""),
        payload.get("training_dataset_bq_uri", ""),
        payload.get("protected_attribute", ""),
        payload.get("alert_email", ""),
    )
    return {"job_reference": name}
