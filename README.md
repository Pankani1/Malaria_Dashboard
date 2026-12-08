# Ghana Malaria Intelligence Dashboard

## A Ghana-focused malaria analytics, forecasting and surveillance intelligence platform

**Stack:** Next.js 14 + TypeScript + Supabase/PostgreSQL + Python FastAPI + scikit-learn

---

## What this platform does

A data science and public health portfolio project demonstrating:

- **Malaria surveillance analytics** — regional trends, demographics, seasonal patterns
- **Forecasting** — seasonal naive, ridge and gradient boosting compared by time-ordered backtest, with empirical prediction intervals
- **Statistical anomaly detection** — z-score based potential anomaly identification  
- **Environmental correlation** — rainfall/temperature vs. malaria case analysis
- **Data provenance** — every metric traceable to its source with full methodology
- **Data classification** — OBSERVED / ESTIMATED / CALCULATED / PREDICTED distinction throughout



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
-- Run in the Supabase SQL Editor, in this order:
-- supabase/schema.sql
-- supabase/migrations/001_intelligence_schema.sql
-- supabase/migrations/002_security_and_provenance_fixes.sql
-- supabase/migrations/003_geography_indicators_provenance.sql
```

### Staff accounts
There is no public sign-up. In Supabase: **Authentication > Providers > Email**, turn off new sign-ups, then add the user under **Authentication > Users**. Make the first administrator in the SQL Editor:

```sql
insert into profiles (id, email, role)
select id, email, 'admin' from auth.users where email = 'you@example.com'
on conflict (id) do update set role = 'admin';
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

- **Candidates:** seasonal naive, ridge regression on lags, gradient boosting on lags
- **Features:** case lags 1, 2, 3, 12 and calendar month (no future information)
- **Selection:** lowest MAE on a 24-month rolling-origin validation window
- **Reported accuracy:** MAE, RMSE, MAPE on the following 12 months
- **Intervals:** 80% empirical error quantiles, with measured test coverage
- **Data:** synthetic. Scores say nothing about performance on real surveillance data.

## Tests

```bash
pip install -r ml-service/requirements.txt pytest "httpx<0.28"   # Python 3.10 to 3.12
cd ml-service && python -m pytest tests
# Database rules (local PostgreSQL + PostGIS only, never a Supabase project):
supabase/tests/run.sh
```

See [docs/AUDIT_AND_PLAN.md](docs/AUDIT_AND_PLAN.md) for what is fixed and what remains.

---

## Environment Variables

See [.env.example](.env.example) for all required variables.

**Never commit** `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, or `ML_SERVICE_API_KEY`.

---

## Known Limitations

1. **Synthetic data only.** No GHS, WHO, CHIRPS or ERA5 values are loaded.
2. **Staff sign-in is basic.** No password reset or in-app user management.
3. **No map, districts or admin area yet.**
4. **Next.js 14** still has published advisories that need a major-version upgrade.
