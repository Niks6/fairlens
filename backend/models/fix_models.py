from typing import Any

from pydantic import BaseModel


class FixApplyResponse(BaseModel):
    fix_type: str
    before: dict[str, Any]
    after: dict[str, Any]
    before_score: float
    after_score: float
    fixed_dataset_rows: int
    plain_explanation: str | None = None
