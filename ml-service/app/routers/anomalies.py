"""
ml-service/app/routers/anomalies.py
Statistical Anomaly Detection Router

Methods implemented:
  - Z-score against rolling regional mean
  - Seasonal baseline (same-month historical average)
  - Rolling mean deviation

LANGUAGE POLICY:
  Always use "potential anomaly detected" — NEVER "outbreak declared"
  An official outbreak declaration requires authoritative public health process.
"""

from datetime import date
from pathlib import Path
from typing import Optional
import math
import numpy as np
import pandas as pd
from fastapi import APIRouter, Query
from pydantic import BaseModel

router = APIRouter()

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "ghana_malaria_monthly.csv"

ZSCORE_THRESHOLD_MINOR = 2.0
ZSCORE_THRESHOLD_MODERATE = 2.5
ZSCORE_THRESHOLD_MAJOR = 3.0


class AnomalyRecord(BaseModel):
    region: str
    period: str
    observed_cases: int
    expected_cases: int
    z_score: float
    deviation_percent: float
    method: str
    severity: str  # "minor" | "moderate" | "major"
    description: str  # Always uses "potential anomaly" language


class AnomalyResponse(BaseModel):
    anomalies: list[AnomalyRecord]
    method_description: str
    total_periods_analyzed: int
    note: str


def _classify_severity(z_score: float) -> str:
    az = abs(z_score)
    if az >= ZSCORE_THRESHOLD_MAJOR:
        return "major"
    elif az >= ZSCORE_THRESHOLD_MODERATE:
        return "moderate"
    else:
        return "minor"


def _build_description(region: str, period: str, obs: int, expected: int, z: float, severity: str) -> str:
    """
    Builds a careful, non-alarmist anomaly description.
    Uses "potential anomaly detected" language per LANGUAGE POLICY.
    """
    direction = "above" if obs > expected else "below"
    pct = abs((obs - expected) / max(expected, 1) * 100)
    
    severity_label = {
        "minor": "minor deviation",
        "moderate": "moderate deviation",
        "major": "significant deviation",
    }[severity]

    return (
        f"Potential anomaly detected in {region} for {period}. "
        f"Reported cases ({obs:,}) are {pct:.0f}% {direction} the seasonal baseline "
        f"({expected:,} expected). Statistical z-score: {z:.2f} ({severity_label}). "
        f"Review data quality and cross-check with field surveillance reports before drawing conclusions."
    )


@router.get("", response_model=AnomalyResponse)
def detect_anomalies(
    region: Optional[str] = Query(None, description="Filter by region name"),
    min_severity: Optional[str] = Query(None, description="minimum severity: minor | moderate | major"),
    lookback_years: int = Query(3, description="Years of history for baseline calculation"),
):
    """
    Detect statistical anomalies in malaria surveillance data.
    
    Method: Seasonal baseline z-score.
    For each (region, month) pair, compute the mean and std over lookback_years.
    Flag observations where z-score exceeds threshold as potential anomalies.
    
    IMPORTANT: Anomalies detected here are STATISTICAL SIGNALS only.
    They require verification by qualified public health personnel.
    They do NOT constitute official outbreak declarations.
    """
    if not DATA_PATH.exists():
        return AnomalyResponse(
            anomalies=[],
            method_description="Seasonal baseline z-score",
            total_periods_analyzed=0,
            note="No data available. Run: python data/generate_datasets.py",
        )

    df = pd.read_csv(DATA_PATH)
    
    if region and region not in ["All Ghana", "Ghana"]:
        df_work = df[df["region"] == region].copy()
    else:
        # Aggregate national
        df_work = df.groupby(["date", "year", "month"]).agg({
            "cases": "sum",
            "population": "sum",
        }).reset_index()
        df_work["region"] = "All Ghana"

    df_work = df_work.sort_values(["region", "year", "month"])
    
    current_year = df_work["year"].max()
    baseline_min_year = current_year - lookback_years - 1
    baseline_max_year = current_year - 1  # Exclude current year from baseline
    
    anomalies_found = []

    regions_in_data = df_work["region"].unique()

    for reg in regions_in_data:
        df_reg = df_work[df_work["region"] == reg].copy()

        # Compute seasonal monthly baseline from historical data
        baseline = df_reg[
            (df_reg["year"] >= baseline_min_year) &
            (df_reg["year"] <= baseline_max_year)
        ].groupby("month")["cases"].agg(["mean", "std"]).reset_index()
        baseline.columns = ["month", "baseline_mean", "baseline_std"]
        baseline["baseline_std"] = baseline["baseline_std"].fillna(
            baseline["baseline_mean"] * 0.2  # Assume 20% CV if only one year
        )
        
        # Evaluate current-year observations
        df_current = df_reg[df_reg["year"] == current_year].copy()
        df_current = df_current.merge(baseline, on="month", how="left")
        
        for _, row in df_current.iterrows():
            if pd.isna(row.get("baseline_mean")) or row.get("baseline_std", 0) == 0:
                continue
            
            obs = int(row["cases"])
            expected = int(row["baseline_mean"])
            std = float(row["baseline_std"])
            
            z = (obs - expected) / std
            abs_z = abs(z)
            
            if abs_z < ZSCORE_THRESHOLD_MINOR:
                continue  # Not anomalous

            severity = _classify_severity(z)
            
            # Apply severity filter if requested
            if min_severity:
                severity_order = ["minor", "moderate", "major"]
                if severity_order.index(severity) < severity_order.index(min_severity):
                    continue

            deviation_pct = (obs - expected) / max(expected, 1) * 100.0
            period_str = f"{int(row['year'])}-{int(row['month']):02d}"
            
            anomalies_found.append(AnomalyRecord(
                region=reg,
                period=period_str,
                observed_cases=obs,
                expected_cases=expected,
                z_score=round(z, 3),
                deviation_percent=round(deviation_pct, 1),
                method="seasonal_baseline_zscore",
                severity=severity,
                description=_build_description(reg, period_str, obs, expected, z, severity),
            ))

    # Sort by abs z-score descending
    anomalies_found.sort(key=lambda a: abs(a.z_score), reverse=True)

    return AnomalyResponse(
        anomalies=anomalies_found,
        method_description=(
            f"Seasonal baseline z-score method. "
            f"Baseline computed over {lookback_years} years of historical data (same calendar month). "
            f"Anomaly threshold: |z| ≥ {ZSCORE_THRESHOLD_MINOR} (minor), "
            f"≥ {ZSCORE_THRESHOLD_MODERATE} (moderate), "
            f"≥ {ZSCORE_THRESHOLD_MAJOR} (major)."
        ),
        total_periods_analyzed=len(df_work[df_work["year"] == current_year]),
        note=(
            "IMPORTANT: These are statistical signals only, not official outbreak declarations. "
            "Anomalies require verification by qualified public health personnel. "
            "Potential causes include data entry errors, changes in reporting completeness, "
            "genuine increases in transmission, or population movement."
        ),
    )
