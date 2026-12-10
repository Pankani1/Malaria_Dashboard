import base64
import os
import io

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import data, forecasting
from app.main import app
from app.routers import classify

os.environ["ML_SERVICE_API_KEY"] = "test-key"
client = TestClient(app, headers={"X-API-Key": "test-key"})


@pytest.fixture
def synthetic(tmp_path, monkeypatch):
    """Eight years of a clean seasonal series for two regions."""
    months = pd.period_range("2018-01", periods=96, freq="M")
    rows = [
        {"date": str(m), "year": m.year, "month": m.month, "region": region,
         "population": 1_000_000, "cases": int(base + 300 * np.sin(2 * np.pi * m.month / 12) + (i % 7) * 5),
         "rainfall_mm": 100.0, "temp_c": 28.0, "humidity_percent": 70.0}
        for region, base in (("Ashanti", 2000), ("Volta", 1000))
        for i, m in enumerate(months)
    ]
    path = tmp_path / "monthly.csv"
    pd.DataFrame(rows).to_csv(path, index=False)
    monkeypatch.setattr(data, "MONTHLY_CSV", path)
    return pd.DataFrame(rows)


def test_default_data_dir_matches_generator():
    assert data.DATA_DIR.name == "data"
    assert (data.DATA_DIR / "generate_datasets.py").exists()


def test_backtest_never_sees_the_future(synthetic):
    series = forecasting.monthly_series(synthetic, "Ashanti")
    seen = []

    def spy(train, horizon):
        seen.append(train.index[-1])
        return np.zeros(horizon)

    forecasting.backtest(series, spy, 60, 72, 3)
    assert seen == list(series.index[59:71])


def test_national_series_sums_regions(synthetic):
    total = forecasting.monthly_series(synthetic, "All Ghana")
    parts = sum(forecasting.monthly_series(synthetic, r) for r in ("Ashanti", "Volta"))
    assert total.equals(parts)


def test_missing_month_is_rejected(synthetic):
    gappy = synthetic[synthetic["date"] != "2020-03"]
    with pytest.raises(ValueError, match="missing months"):
        forecasting.monthly_series(gappy, "Ashanti")


def test_forecast_is_deterministic_and_bounded(synthetic):
    body = {"region": "Ashanti", "horizonMonths": 6}
    first, second = client.post("/forecast", json=body).json(), client.post("/forecast", json=body).json()
    assert first == second
    assert first["classification"] == "PREDICTED" and first["data_is_synthetic"] is True
    assert [f["date"] for f in first["forecast"]][0] == "2026-01"
    assert all(f["lower"] <= f["predictedCases"] <= f["upper"] for f in first["forecast"])
    scores = first["metrics"]["validation_mae_by_model"]
    assert first["model"] == min(scores, key=scores.get)


def test_no_data_means_no_forecast(tmp_path, monkeypatch):
    monkeypatch.setattr(data, "MONTHLY_CSV", tmp_path / "absent.csv")
    assert client.post("/forecast", json={}).status_code == 503


def test_bad_requests(synthetic):
    assert client.post("/forecast", json={"region": "Atlantis"}).status_code == 422
    assert client.post("/forecast", json={"horizonMonths": 99}).status_code == 422


def test_classifier_never_invents_a_diagnosis(tmp_path, monkeypatch):
    monkeypatch.setattr(classify, "MODEL_PATH", tmp_path / "none.joblib")
    buf = io.BytesIO()
    Image.new("RGB", (8, 8)).save(buf, "PNG")
    url = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
    assert client.post("/classify", json={"imageBase64": url}).status_code == 503


def test_anomaly_flags_a_spike(synthetic):
    df = synthetic.copy()
    df.loc[(df["region"] == "Ashanti") & (df["date"] == "2025-06"), "cases"] = 20000
    df.to_csv(data.MONTHLY_CSV, index=False)
    found = client.get("/anomalies", params={"region": "Ashanti"}).json()["anomalies"]
    assert found[0]["period"] == "2025-06"
    assert found[0]["description"].startswith("Potential anomaly detected")
