import asyncio
import os
from typing import Optional

from google.cloud import storage


class GCSService:
    def __init__(self):
        self._bucket_name = os.getenv("GCS_BUCKET_NAME", "")
        self._mock = os.getenv("FAIRLENS_MOCK_GCS", "").lower() in ("1", "true", "yes")

    def _bucket(self):
        client = storage.Client(project=os.getenv("GOOGLE_CLOUD_PROJECT"))
        return client.bucket(self._bucket_name)

    async def upload_bytes(self, data: bytes, path: str, content_type: str = "text/csv") -> str:
        if self._mock or not self._bucket_name:

            async def _noop():
                return f"gs://mock/{path}"

            return await _noop()

        def _upload():
            blob = self._bucket().blob(path)
            blob.upload_from_string(data, content_type=content_type)
            return f"gs://{self._bucket_name}/{path}"

        return await asyncio.to_thread(_upload)

    async def download_bytes(self, path: str) -> bytes:
        if self._mock or not self._bucket_name:
            return b""

        def _dl():
            blob = self._bucket().blob(path)
            return blob.download_as_bytes()

        return await asyncio.to_thread(_dl)
