"""Where the service finds its development data."""
import os
from pathlib import Path

# data/generate_datasets.py writes to <repo>/data, one level above ml-service.
DATA_DIR = Path(os.getenv("MALARIA_DATA_DIR") or Path(__file__).resolve().parents[2] / "data")
MONTHLY_CSV = DATA_DIR / "ghana_malaria_monthly.csv"
DEMOGRAPHICS_CSV = DATA_DIR / "ghana_demographics.csv"
