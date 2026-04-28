from pydantic import BaseModel


class LargeUploadResponse(BaseModel):
    dataset_id: str
    gcs_uri: str
    size_bytes: int
