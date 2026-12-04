from pathlib import Path
import pandas as pd
from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "ghana_malaria_monthly.csv"
DEMO_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "ghana_demographics.csv"


class RegionRisk(BaseModel):
    region: str
    population: int
    cases: int
    incidence_rate_per_100k: float
    risk_level: str
    under_5_percentage: float
    recommendation: str


class RiskAssessmentResponse(BaseModel):
    regions: list[RegionRisk]
    high_risk_count: int
    total_national_cases: int


@router.get("", response_model=RiskAssessmentResponse)
def get_risk_assessment():
    if not DATA_PATH.exists():
        # Fallback response
        return {
            "regions": [],
            "high_risk_count": 0,
            "total_national_cases": 0
        }

    df = pd.read_csv(DATA_PATH)
    demo_df = pd.read_csv(DEMO_PATH) if DEMO_PATH.exists() else None

    # Get most recent 12 months
    latest_year = df["year"].max()
    latest_df = df[df["year"] == latest_year]

    # Aggregate by region
    grouped = latest_df.groupby("region").agg({
        "cases": "sum",
        "population": "first",
        "hospitalizations": "sum",
        "deaths": "sum"
    }).reset_index()

    regions_out = []
    high_risk_count = 0
    total_cases = int(grouped["cases"].sum())

    for _, r in grouped.iterrows():
        pop = int(r["population"])
        cases = int(r["cases"])
        inc_rate = round((cases / pop) * 100000.0, 1)

        if inc_rate > 3000:
            risk = "Severe"
            high_risk_count += 1
            rec = "Prioritize Immediate Indoor Residual Spraying (IRS) & Emergency ITN mass distribution."
        elif inc_rate > 2000:
            risk = "High"
            high_risk_count += 1
            rec = "Deploy targeted Seasonal Malaria Chemoprevention (SMC) & increase ACT clinical stock."
        elif inc_rate > 1000:
            risk = "Moderate"
            rec = "Enhance community bed net usage campaigns & larviciding in vector breeding sites."
        else:
            risk = "Low"
            rec = "Maintain standard epidemiological surveillance & routine health facility testing."

        # Get demographic under-5 percentage if available
        under_5_pct = 42.5
        if demo_df is not None:
            reg_demo = demo_df[(demo_df["region"] == r["region"]) & (demo_df["year"] == latest_year)]
            if len(reg_demo) > 0:
                tot_u5 = reg_demo["under_5_cases"].sum()
                tot_reg_cases = reg_demo["under_5_cases"].sum() + reg_demo["five_to_14_cases"].sum() + reg_demo["over_15_cases"].sum()
                if tot_reg_cases > 0:
                    under_5_pct = round((tot_u5 / tot_reg_cases) * 100.0, 1)

        regions_out.append({
            "region": r["region"],
            "population": pop,
            "cases": cases,
            "incidence_rate_per_100k": inc_rate,
            "risk_level": risk,
            "under_5_percentage": under_5_pct,
            "recommendation": rec
        })

    # Sort regions by incidence rate descending
    regions_out.sort(key=lambda x: x["incidence_rate_per_100k"], reverse=True)

    return {
        "regions": regions_out,
        "high_risk_count": high_risk_count,
        "total_national_cases": total_cases
    }
