import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app import data
from app.forecasting import forecast_series, monthly_series

router = APIRouter()


class ForecastRequest(BaseModel):
    region: str = "All Ghana"
    horizonMonths: int = Field(6, ge=1, le=12)


@router.post("")
def forecast(req: ForecastRequest):
    if not data.MONTHLY_CSV.exists():
        # No data means no forecast. Never substitute invented numbers.
        raise HTTPException(503, "No data. Run: python data/generate_datasets.py")
    df = pd.read_csv(data.MONTHLY_CSV)
    try:
        series = monthly_series(df, req.region)
        result = forecast_series(series, req.horizonMonths)
    except ValueError as exc:
        raise HTTPException(422, str(exc))

    rows = df if req.region in ("All Ghana", "Ghana", "Nationwide") else df[df["region"] == req.region]
    climate = rows.groupby("date")[["rainfall_mm", "temp_c"]].mean()
    history = [
        {
            "date": str(period),
            "cases": int(cases),
            "rainfall_mm": round(float(climate.loc[str(period), "rainfall_mm"]), 1),
            "temp_c": round(float(climate.loc[str(period), "temp_c"]), 1),
        }
        for period, cases in series.tail(24).items()
    ]
    return {
        "region": req.region,
        "classification": "PREDICTED",
        # The only data source today is the synthetic generator.
        "data_is_synthetic": True,
        "history": history,
        **result,
    }
