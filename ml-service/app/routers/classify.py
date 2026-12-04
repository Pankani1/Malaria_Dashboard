import base64
import io
from pathlib import Path

import joblib
import numpy as np
from fastapi import APIRouter, HTTPException
from PIL import Image
from pydantic import BaseModel

router = APIRouter()

MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "classifier_model.joblib"
IMG_SIZE = (32, 32)  # must match train_classifier.py


class ClassifyRequest(BaseModel):
    imageBase64: str


class ClassifyResponse(BaseModel):
    label: str
    confidence: float


def _load_model():
    if MODEL_PATH.exists():
        return joblib.load(MODEL_PATH)
    return None


def _preprocess(image_b64: str) -> np.ndarray:
    try:
        raw = base64.b64decode(image_b64)
        img = Image.open(io.BytesIO(raw)).convert("RGB").resize(IMG_SIZE)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image data")
    return np.array(img).flatten().reshape(1, -1) / 255.0


@router.post("", response_model=ClassifyResponse)
def classify(req: ClassifyRequest):
    features = _preprocess(req.imageBase64)
    model = _load_model()

    if model is not None:
        proba = model.predict_proba(features)[0]
        classes = model.classes_
        idx = int(np.argmax(proba))
        return {"label": classes[idx], "confidence": float(proba[idx])}

    # Fallback before a real model is trained: deterministic placeholder
    # based on average pixel intensity, purely so the endpoint responds.
    avg_intensity = float(features.mean())
    label = "parasitized" if avg_intensity < 0.5 else "uninfected"
    return {"label": label, "confidence": 0.55}
