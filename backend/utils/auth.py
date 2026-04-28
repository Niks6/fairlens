import os

import firebase_admin
from fastapi import Header, HTTPException
from firebase_admin import auth, credentials

if not firebase_admin._apps:
    cred_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")
    if cred_path and os.path.isfile(cred_path):
        cred = credentials.Certificate(cred_path)
    else:
        cred = credentials.ApplicationDefault()
    try:
        firebase_admin.initialize_app(cred)
    except ValueError:
        firebase_admin.initialize_app()


async def verify_firebase_token(authorization: str = Header(...)):
    if os.getenv("DISABLE_AUTH", "").lower() in ("1", "true", "yes"):
        return {"uid": os.getenv("DEV_USER_ID", "local-dev-user")}

    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.split(" ", 1)[1]
    try:
        return auth.verify_id_token(token)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Invalid token: {e}") from e
