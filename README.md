# Ghana Malaria Intelligence Dashboard

## A Ghana-focused malaria analytics, forecasting and surveillance intelligence platform

**Stack:** Next.js 14 + TypeScript + Supabase/PostgreSQL + Python FastAPI + scikit-learn

---

## What this platform does

A data science and public health portfolio project demonstrating:

- **Malaria surveillance analytics** — regional trends, demographics, seasonal patterns
- **ML forecasting** — Gradient Boosting time-series prediction with confidence intervals
- **Statistical anomaly detection** — z-score based potential anomaly identification  
- **Environmental correlation** — rainfall/temperature vs. malaria case analysis
- **Data provenance** — every metric traceable to its source with full methodology
- **Data classification** — OBSERVED / ESTIMATED / CALCULATED / PREDICTED distinction throughout

> ⚠️ **Development Notice:** This platform currently uses **synthetic/simulated data** generated to approximate Ghana epidemiological patterns. Case counts DO NOT represent real public health statistics. See [DATA_SOURCES.md](docs/DATA_SOURCES.md).

---

## Architecture

```
                       DATA SOURCES
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
     Ghana GHS           WHO GHO         Climate
     HMIS (TBD)          Annual Est.     CHIRPS/ERA5
          │                 │                 │
          └─────────────────┼─────────────────┘
                            ▼
                  PYTHON DATA PIPELINE
                  /python/ingestion/
                            │
                            ▼
               SUPABASE POSTGRESQL + PostGIS
               (malaria_observations, predictions, anomalies...)
                            │
              ┌─────────────┴─────────────┐
              │                           │
         NEXT.JS (App Router)         FastAPI ML
         /app/api/*                   /ml-service/
         Dashboard Pages             Forecasting
         Auth (Supabase)             Anomaly Detection
              │                           │
              └─────────────┬─────────────┘
                            ▼
                    USER DASHBOARD
```

---

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.10+
- Supabase project (or use existing)

### 1. Clone and install
```bash
git clone <repo>
cd malaria-dashboard
npm install
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
```

### 2. Database setup
```sql
-- Run in Supabase SQL Editor:
-- supabase/migrations/001_intelligence_schema.sql
```

### 3. Generate development data
```bash
python data/generate_datasets.py
```

### 4. Start the FastAPI ML service
```bash
cd ml-service
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: http://localhost:8000/health

### 5. Start Next.js
```bash
npm run dev
```
Open: http://localhost:3000

---

## Project Structure

```
malaria-dashboard/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Landing page
│   ├── layout.tsx                # Root layout + navbar
│   ├── dashboard/
│   │   ├── page.tsx              # Main analytics dashboard
│   │   ├── anomalies/page.tsx    # Statistical anomaly detection
│   │   └── data-sources/page.tsx # Data provenance transparency
│   ├── api/
│   │   ├── malaria/summary/      # National/regional case summary
│   │   ├── malaria/trends/       # Time-series trend data
│   │   ├── regions/              # Ghana 16 regions
│   │   ├── predictions/          # ML forecasts
│   │   ├── anomalies/            # Anomaly detection
│   │   ├── environment/          # Climate/environmental data
│   │   ├── data-sources/         # Data source registry
│   │   ├── forecast/             # Legacy: proxies to ML service
│   │   ├── risk/                 # Legacy: risk assessment
│   │   ├── alerts/               # Legacy: SMS alerts
│   │   └── classify/             # Legacy: blood smear classification
│   └── [other legacy pages...]
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser Supabase client
│   │   └── server.ts             # Server-side Supabase client
│   ├── supabaseClient.ts         # Legacy client (kept for compatibility)
│   └── mlClient.ts               # ML service client
│
├── types/
│   ├── database.ts               # Supabase row types
│   └── malaria.ts                # Domain types + DataClassification
│
├── components/                   # Reusable React components
│   ├── KpiCards.tsx
│   ├── RegionalHeatmap.tsx
│   ├── ClimateCorrelationChart.tsx
│   ├── DemographicBreakdown.tsx
│   └── ActionableInsights.tsx
│
├── python/                       # Data engineering pipeline
│   └── ingestion/
│       ├── ghs_adapter.py        # Ghana Health Service HMIS adapter
│       └── who_adapter.py        # WHO GHO API adapter
│
├── ml-service/                   # FastAPI ML microservice
│   ├── app/
│   │   ├── main.py
│   │   ├── models/               # Trained .joblib model files
│   │   └── routers/
│   │       ├── forecast.py       # Case count forecasting
│   │       ├── risk.py           # Regional risk assessment
│   │       ├── classify.py       # Blood smear CV
│   │       ├── anomalies.py      # Statistical anomaly detection
│   │       └── environment.py    # Climate data
│   ├── train/
│   │   ├── train_forecast.py     # GBM training script
│   │   ├── train_risk.py
│   │   └── train_classifier.py
│   └── requirements.txt
│
├── supabase/
│   ├── schema.sql                # Legacy v1 schema (preserved)
│   └── migrations/
│       └── 001_intelligence_schema.sql  # v2 intelligence schema
│
├── data/                         # Development datasets (gitignored)
│   ├── generate_datasets.py      # Synthetic data generator
│   ├── ghana_malaria_monthly.csv
│   ├── ghana_demographics.csv
│   └── who_malaria_cases.csv
│
└── docs/
    ├── ARCHITECTURE.md
    ├── DATA_SOURCES.md
    ├── DATA_DICTIONARY.md
    ├── DATA_PIPELINE.md
    └── ML_METHODOLOGY.md
```

---

## Data Classification System

**Mandatory** — every metric carries one of:

| Classification | Badge Color | Description |
|---|---|---|
| `OBSERVED` | Cyan | GHS reported surveillance data — raw field reports |
| `ESTIMATED` | Blue | WHO modelled values — accounts for under-reporting |
| `CALCULATED` | Emerald | Derived metrics (incidence rate, positivity, CFR) |
| `PREDICTED` | Amber | ML model forecast output |

**Never mix OBSERVED + ESTIMATED** — they answer different questions.

---

## Data Sources

| Source | Organization | Type | Coverage |
|---|---|---|---|
| GHS Malaria Surveillance (Synthetic) | Ghana Health Service | OBSERVED | Regional / Monthly |
| WHO World Malaria Report | WHO | ESTIMATED | National / Annual |
| Climate Data (Synthetic CHIRPS-like) | — | OBSERVED | Regional / Monthly |
| Ghana Population Projections | Ghana Statistical Service | ESTIMATED | Regional / Annual |
| ML Gradient Boosting Forecast | Internal | PREDICTED | Regional / Monthly |

See [DATA_SOURCES.md](docs/DATA_SOURCES.md) for full documentation.

---

## API Endpoints

### Next.js (Public)
| Endpoint | Description |
|---|---|
| `GET /api/malaria/summary` | National/regional case summary |
| `GET /api/malaria/trends` | Time-series trend data |
| `GET /api/regions` | Ghana 16 regions |
| `GET /api/predictions` | ML forecasts |
| `GET /api/anomalies` | Statistical anomaly signals |
| `GET /api/environment` | Climate observations |
| `GET /api/data-sources` | Data source registry |

### FastAPI ML Service (Server-to-Server Only)
| Endpoint | Description |
|---|---|
| `GET /health` | Service health |
| `POST /forecast` | Case count forecast |
| `GET /risk` | Regional risk assessment |
| `POST /classify` | Blood smear image classification |
| `GET /anomalies` | Statistical anomaly detection |
| `GET /environment` | Climate data |

---

## Forecasting Model

- **Algorithm:** Gradient Boosting Regressor (scikit-learn)
- **Features:** Month (sin/cos cyclical), rainfall lag-1, case lags (1, 2, 12 months), region encoding
- **Split:** Chronological 80/20 — NOT randomly shuffled
- **Evaluation:** R², MAE, RMSE
- **Training data:** Synthetic 8-year monthly regional dataset

> See [ML_METHODOLOGY.md](docs/ML_METHODOLOGY.md) for full model documentation.

---

## Environment Variables

See [.env.example](.env.example) for all required variables.

**Never commit** `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, or `ML_SERVICE_API_KEY`.

---

## Known Limitations

1. **Synthetic data** — no real GHS surveillance data integrated yet
2. **No authentication implemented** — Supabase Auth scaffolded but not wired
3. **ML model trained on synthetic data** — performance on real data unvalidated
4. **No PostGIS boundaries loaded** — geographic columns exist but no GeoJSON ingested
5. **No WHO API integration yet** — WHO adapter implemented but not running automatically
6. **Prediction intervals are approximate** — GBM doesn't produce native intervals; using ±18% envelope

---

## Recommended Next Steps

1. Obtain authorized GHS HMIS data access → replace synthetic data
2. Integrate WHO GHO API (`python/ingestion/who_adapter.py`)
3. Load Ghana administrative boundary GeoJSON into PostGIS
4. Implement Supabase Auth login page
5. Add SARIMA/statsmodels seasonal model as additional baseline
6. Load real CHIRPS rainfall data
7. Validate ML model against real surveillance data before any operational use
8. Implement proper prediction intervals (quantile regression forests)
