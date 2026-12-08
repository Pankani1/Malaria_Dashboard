"""
Evaluate the forecasting candidates and print time-ordered backtest results.

The service fits on demand, so there is no model file to save.
Usage:  python ml-service/train/train_forecast.py [region] [horizon]
"""
import json
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import data  # noqa: E402
from app.forecasting import forecast_series, monthly_series  # noqa: E402


def main():
    region = sys.argv[1] if len(sys.argv) > 1 else "All Ghana"
    horizon = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    if not data.MONTHLY_CSV.exists():
        sys.exit("No data. Run: python data/generate_datasets.py")
    result = forecast_series(monthly_series(pd.read_csv(data.MONTHLY_CSV), region), horizon)
    print(json.dumps({"region": region, **result}, indent=2))


if __name__ == "__main__":
    main()
