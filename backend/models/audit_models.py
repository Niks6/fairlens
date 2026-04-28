from typing import Any, Optional

from pydantic import BaseModel, Field


class AuditStartResponse(BaseModel):
    audit_id: str
    fairness_score: float
    audit_results: dict[str, Any]
    gemini_report: dict[str, Any]


class AuditDocument(BaseModel):
    id: str
    user_id: str
    organization: str
    use_case: str
    created_at: str
    fairness_score: float
    protected_attributes: list[str]
    label_column: str
    dataset_rows: int
    audit_results: dict[str, Any]
    gemini_report: dict[str, Any]
    status: str
    fixes: Optional[list] = Field(default_factory=list)
