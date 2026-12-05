"""
ml-service/app/routers/environment.py
Environmental Data Router

Serves environmental observations (rainfall, temperature, humidity)
from the synthetic ghana_malaria_monthly.csv for development.

For production: replace with actual CHIRPS/ERA5 data from Supabase.
"""

from typing import Optional
import pandas as pd
from fastapi import APIRouter, Query
from pydantic import BaseModel

from app import data

router = APIRouter()



class EnvironmentalPoint(BaseModel):
    period: str
    region: str
    rainfall_mm: float
    temp_c: float
    humidity_percent: float
    classification: str = "ESTIMATED"  # generated, not measured
    source: str = "Synthetic CHIRPS-like (development)"


class EnvironmentResponse(BaseModel):
    data: list[EnvironmentalPoint]
    region: str
    note: str


@router.get("", response_model=EnvironmentResponse)
def get_environment(
    region: str = Query("All Ghana", description="Region name or 'All Ghana'"),
    start: str = Query("2023-01", description="Start period YYYY-MM"),
    end: str = Query("2026-12", description="End period YYYY-MM"),
):
    if not data.MONTHLY_CSV.exists():
        return EnvironmentResponse(
            data=[],
            region=region,
            note="No data file found. Run: python data/generate_datasets.py",
        )

    df = pd.read_csv(data.MONTHLY_CSV)
    
    if region and region not in ["All Ghana", "Ghana"]:
        df = df[df["region"] == region]
    else:
        # National average
        df = df.groupby(["date", "year", "month"]).agg({
            "rainfall_mm": "mean",
            "temp_c": "mean",
            "humidity_percent": "mean",
        }).reset_index()
        df["region"] = "All Ghana"

    df = df[(df["date"] >= start) & (df["date"] <= end)]
    df = df.sort_values(["year", "month"])

    points = []
    for _, row in df.iterrows():
        points.append(EnvironmentalPoint(
            period=str(row["date"]),
            region=str(row.get("region", region)),
            rainfall_mm=round(float(row.get("rainfall_mm", 0)), 1),
            temp_c=round(float(row.get("temp_c", 0)), 1),
            humidity_percent=round(float(row.get("humidity_percent", 0)), 1),
        ))

    return EnvironmentResponse(
        data=points,
        region=region,
        note=(
            "SYNTHETIC DATA — generated to approximate Ghana climate patterns for development. "
            "For production: integrate CHIRPS (0.05° rainfall) and ERA5 (temperature/humidity) datasets."
        ),
    )
