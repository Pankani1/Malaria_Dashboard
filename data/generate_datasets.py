import os
import csv
import math
import random
from datetime import datetime

# 16 Administrative Regions of Ghana with baseline population & risk weights
GHANA_REGIONS = [
    {"name": "Ashanti", "pop": 5400000, "base_incidence": 240, "climate_factor": 1.2},
    {"name": "Greater Accra", "pop": 5450000, "base_incidence": 110, "climate_factor": 0.8},
    {"name": "Eastern", "pop": 2900000, "base_incidence": 280, "climate_factor": 1.3},
    {"name": "Central", "pop": 2800000, "base_incidence": 230, "climate_factor": 1.1},
    {"name": "Western", "pop": 2100000, "base_incidence": 310, "climate_factor": 1.4},
    {"name": "Northern", "pop": 1900000, "base_incidence": 350, "climate_factor": 1.5},
    {"name": "Upper East", "pop": 1300000, "base_incidence": 390, "climate_factor": 1.6},
    {"name": "Upper West", "pop": 900000, "base_incidence": 410, "climate_factor": 1.7},
    {"name": "Volta", "pop": 1900000, "base_incidence": 220, "climate_factor": 1.0},
    {"name": "Oti", "pop": 750000, "base_incidence": 270, "climate_factor": 1.2},
    {"name": "Western North", "pop": 950000, "base_incidence": 320, "climate_factor": 1.4},
    {"name": "Ahafo", "pop": 600000, "base_incidence": 260, "climate_factor": 1.1},
    {"name": "Bono", "pop": 1200000, "base_incidence": 250, "climate_factor": 1.1},
    {"name": "Bono East", "pop": 1200000, "base_incidence": 290, "climate_factor": 1.3},
    {"name": "Savannah", "pop": 650000, "base_incidence": 360, "climate_factor": 1.5},
    {"name": "North East", "pop": 650000, "base_incidence": 380, "climate_factor": 1.6},
]

def generate_data():
    random.seed(42)
    os.makedirs("data", exist_ok=True)
    
    monthly_rows = []
    demo_rows = []
    who_rows = []
    
    # 2018 to 2026 (July)
    start_year = 2018
    end_year = 2026
    
    for year in range(start_year, end_year + 1):
        max_month = 7 if year == 2026 else 12
        for month in range(1, max_month + 1):
            # Monthly rainfall peak in Ghana (May-July & Sept-Oct)
            # Rainy season 1: May (m=5) to July (m=7), Rainy season 2: Sept (m=9) to Oct (m=10)
            if month in [5, 6, 7]:
                rain_base = 210 + random.uniform(-30, 40)
            elif month in [9, 10]:
                rain_base = 160 + random.uniform(-20, 30)
            elif month in [12, 1, 2]: # Harmattan dry season
                rain_base = 15 + random.uniform(-10, 15)
            else:
                rain_base = 70 + random.uniform(-20, 20)
                
            temp_base = 27.5 + 2.5 * math.cos((month - 4) / 12 * 2 * math.pi) + random.uniform(-0.8, 0.8)
            humidity_base = min(95.0, max(45.0, 55.0 + (rain_base / 250.0) * 35.0 + random.uniform(-5, 5)))
            
            for reg in GHANA_REGIONS:
                # Seasonal transmission peak lags rainfall by 1-2 months
                seasonal_multiplier = 1.0 + 0.6 * math.sin(((month - 6) % 12) / 12 * 2 * math.pi)
                climate_mult = (rain_base / 100.0) * 0.4 + (temp_base / 30.0) * 0.6
                
                # Calculate cases
                cases_per_10k = reg["base_incidence"] * seasonal_multiplier * reg["climate_factor"] * climate_mult / 12.0
                cases = int((reg["pop"] / 10000.0) * cases_per_10k * random.uniform(0.9, 1.1))
                
                # Hospitalizations (~12-18% of cases)
                hosp = int(cases * random.uniform(0.12, 0.18))
                
                # Deaths (~0.15% - 0.35% of severe cases)
                deaths = int(cases * random.uniform(0.0015, 0.0035))
                
                # Age distribution: <5 yrs (~42%), 5-14 yrs (~33%), 15+ yrs (~25%)
                under_5_cases = int(cases * random.uniform(0.40, 0.45))
                five_to_14_cases = int(cases * random.uniform(0.30, 0.35))
                over_15_cases = cases - (under_5_cases + five_to_14_cases)
                
                under_5_deaths = int(deaths * random.uniform(0.60, 0.75))
                over_5_deaths = deaths - under_5_deaths
                
                # Risk label
                risk_score = (cases / (reg["pop"] / 100000.0))
                if risk_score > 350:
                    risk_level = "Severe"
                elif risk_score > 220:
                    risk_level = "High"
                elif risk_score > 120:
                    risk_level = "Moderate"
                else:
                    risk_level = "Low"
                
                date_str = f"{year}-{month:02d}"
                
                monthly_rows.append({
                    "date": date_str,
                    "year": year,
                    "month": month,
                    "country": "Ghana",
                    "region": reg["name"],
                    "population": reg["pop"],
                    "cases": cases,
                    "hospitalizations": hosp,
                    "deaths": deaths,
                    "rainfall_mm": round(rain_base, 1),
                    "temp_c": round(temp_base, 1),
                    "humidity_percent": round(humidity_base, 1),
                    "risk_level": risk_level
                })
                
                demo_rows.append({
                    "date": date_str,
                    "year": year,
                    "month": month,
                    "region": reg["name"],
                    "under_5_cases": under_5_cases,
                    "five_to_14_cases": five_to_14_cases,
                    "over_15_cases": over_15_cases,
                    "under_5_deaths": under_5_deaths,
                    "over_5_deaths": over_5_deaths
                })
    
    # Write ghana_malaria_monthly.csv
    with open("data/ghana_malaria_monthly.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(monthly_rows[0].keys()))
        writer.writeheader()
        writer.writerows(monthly_rows)
        
    # Write ghana_demographics.csv
    with open("data/ghana_demographics.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(demo_rows[0].keys()))
        writer.writeheader()
        writer.writerows(demo_rows)

    # Write who_malaria_cases.csv (Simplified country/region monthly format)
    with open("data/who_malaria_cases.csv", "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["country", "region", "year", "month", "cases", "deaths", "rainfall_mm", "temp_c"])
        writer.writeheader()
        for r in monthly_rows:
            writer.writerow({
                "country": r["country"],
                "region": r["region"],
                "year": r["year"],
                "month": r["month"],
                "cases": r["cases"],
                "deaths": r["deaths"],
                "rainfall_mm": r["rainfall_mm"],
                "temp_c": r["temp_c"]
            })
            
    print(f"Generated {len(monthly_rows)} monthly region records in data/")

if __name__ == "__main__":
    generate_data()
