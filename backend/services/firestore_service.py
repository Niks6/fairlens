import asyncio
import os
from typing import Optional

from google.cloud import firestore


class FirestoreService:
    def __init__(self):
        self._collection = os.getenv("FIRESTORE_COLLECTION", "audits")
        self._mock: dict[str, dict] = {}
        self._use_mock = os.getenv("FAIRLENS_MOCK_FIRESTORE", "").lower() in ("1", "true", "yes")

    def _client(self):
        return firestore.Client(project=os.getenv("GOOGLE_CLOUD_PROJECT"))

    async def save_audit(self, audit_id: str, doc: dict) -> None:
        if self._use_mock:
            self._mock[audit_id] = doc
            return

        def _save():
            self._client().collection(self._collection).document(audit_id).set(doc)

        await asyncio.to_thread(_save)

    async def get_audit(self, audit_id: str) -> Optional[dict]:
        if self._use_mock:
            return self._mock.get(audit_id)

        def _get():
            snap = self._client().collection(self._collection).document(audit_id).get()
            return snap.to_dict() if snap.exists else None

        return await asyncio.to_thread(_get)

    async def list_audits(self, user_id: str) -> list[dict]:
        if self._use_mock:
            return [d for d in self._mock.values() if d.get("user_id") == user_id]

        def _list():
            q = self._client().collection(self._collection).where("user_id", "==", user_id)
            items = [s.to_dict() for s in q.stream()]
            items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
            return items

        return await asyncio.to_thread(_list)

    async def append_fix(self, audit_id: str, fix_result: dict) -> None:
        if self._use_mock:
            doc = self._mock.get(audit_id)
            if doc:
                fixes = doc.setdefault("fixes", [])
                fixes.append(fix_result)
            return

        def _append():
            ref = self._client().collection(self._collection).document(audit_id)
            snap = ref.get()
            if not snap.exists:
                return
            data = snap.to_dict() or {}
            fixes = list(data.get("fixes") or [])
            fixes.append(fix_result)
            ref.update({"fixes": fixes})

        await asyncio.to_thread(_append)
