import os
from fastapi.testclient import TestClient
from app.main import app

anon = TestClient(app)


def test_health_is_open():
    assert anon.get("/health").status_code == 200


def test_missing_and_wrong_key_rejected(monkeypatch):
    monkeypatch.setenv("ML_SERVICE_API_KEY", "right")
    for path in ("/risk", "/anomalies", "/environment"):
        assert anon.get(path).status_code == 401
        assert anon.get(path, headers={"X-API-Key": "wrong"}).status_code == 401
    assert anon.post("/forecast", json={"region": "All Ghana", "horizonMonths": 3}).status_code == 401


def test_correct_key_passes_auth(monkeypatch):
    monkeypatch.setenv("ML_SERVICE_API_KEY", "right")
    assert anon.get("/risk", headers={"X-API-Key": "right"}).status_code != 401


def test_unconfigured_service_refuses(monkeypatch):
    monkeypatch.delenv("ML_SERVICE_API_KEY", raising=False)
    monkeypatch.delenv("ML_SERVICE_INSECURE_DEV", raising=False)
    assert anon.get("/risk").status_code == 503


def test_insecure_dev_must_be_explicit(monkeypatch):
    monkeypatch.delenv("ML_SERVICE_API_KEY", raising=False)
    monkeypatch.setenv("ML_SERVICE_INSECURE_DEV", "1")
    assert anon.get("/risk").status_code != 503
