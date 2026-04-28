from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response

from services.firestore_service import FirestoreService
from utils.auth import verify_firebase_token
from utils.pdf_gen import generate_compliance_certificate

router = APIRouter()
firestore = FirestoreService()


@router.get("/{audit_id}")
async def download_certificate(audit_id: str, user=Depends(verify_firebase_token)):
    doc = await firestore.get_audit(audit_id)
    if not doc or doc.get("user_id") != user["uid"]:
        raise HTTPException(status_code=404, detail="Audit not found")

    pdf_bytes = generate_compliance_certificate(doc)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="fairlens-certificate-{audit_id}.pdf"'},
    )
