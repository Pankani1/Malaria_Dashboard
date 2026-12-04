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

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import forecast, risk, classify, anomalies, environment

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
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(forecast.router, prefix="/forecast", tags=["Forecasting"])
app.include_router(risk.router, prefix="/risk", tags=["Risk Assessment"])
app.include_router(classify.router, prefix="/classify", tags=["Image Classification"])
app.include_router(anomalies.router, prefix="/anomalies", tags=["Anomaly Detection"])
app.include_router(environment.router, prefix="/environment", tags=["Environmental Data"])


@app.get("/health", tags=["Health"])
def health():
    """Service health check."""
    return {
        "status": "ok",
        "service": "Ghana Malaria Intelligence ML Service",
        "version": "0.2.0",
        "endpoints": ["/forecast", "/risk", "/classify", "/anomalies", "/environment"],
    }
