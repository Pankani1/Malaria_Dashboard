"""
ml-service/app/main.py
Ghana Malaria Intelligence Platform — FastAPI ML Service

Endpoints:
  GET  /health                   — Service health check
  POST /forecast                 — ML case count forecast
  GET  /risk                     — Regional risk assessment
  POST /classify                 — Blood smear classification
  GET  /anomalies                — Statistical anomaly detection
  GET  /environment              — Environmental observations

NOTE: This service communicates server-to-server with Next.js only.
Do NOT expose this service directly to the public internet.
"""

import hmac
import os

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.routers import forecast, risk, classify, anomalies, environment

def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    """Every route except /health needs the shared key (set ML_SERVICE_API_KEY on both sides).
    Local development without a key must be requested explicitly with ML_SERVICE_INSECURE_DEV=1."""
    expected = os.environ.get("ML_SERVICE_API_KEY")
    if not expected:
        if os.environ.get("ML_SERVICE_INSECURE_DEV") == "1":
            return
        raise HTTPException(503, "ML_SERVICE_API_KEY is not configured on the service")
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(401, "Missing or invalid API key")


app = FastAPI(
    title="Ghana Malaria Intelligence — ML Service",
    version="0.2.0",
    description=(
        "Python ML service for the Ghana Malaria Intelligence Platform. "
        "Provides forecasting, risk assessment, anomaly detection, and environmental data. "
        "Communicates server-to-server with the Next.js application only."
    ),
)

# In production, lock this down to your Next.js app's origin ONLY.
# This service should not be publicly accessible.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-API-Key"],
)

app.include_router(forecast.router, prefix="/forecast", tags=["Forecasting"], dependencies=[Depends(require_api_key)])
app.include_router(risk.router, prefix="/risk", tags=["Risk Assessment"], dependencies=[Depends(require_api_key)])
app.include_router(classify.router, prefix="/classify", tags=["Image Classification"], dependencies=[Depends(require_api_key)])
app.include_router(anomalies.router, prefix="/anomalies", tags=["Anomaly Detection"], dependencies=[Depends(require_api_key)])
app.include_router(environment.router, prefix="/environment", tags=["Environmental Data"], dependencies=[Depends(require_api_key)])


@app.get("/health", tags=["Health"])
def health():
    """Service health check."""
    return {
        "status": "ok",
        "service": "Ghana Malaria Intelligence ML Service",
        "version": "0.2.0",
        "endpoints": ["/forecast", "/risk", "/classify", "/anomalies", "/environment"],
    }
