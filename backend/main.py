import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import audit, certificate, dataset, fix, model, monitor

app = FastAPI(title="FairLens API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(audit.router, prefix="/audit", tags=["audit"])
app.include_router(dataset.router, prefix="/dataset", tags=["dataset"])
app.include_router(model.router, prefix="/model", tags=["model"])
app.include_router(fix.router, prefix="/fix", tags=["fix"])
app.include_router(monitor.router, prefix="/monitor", tags=["monitor"])
app.include_router(certificate.router, prefix="/certificate", tags=["certificate"])


@app.get("/health")
async def health():
    return {"status": "ok"}
