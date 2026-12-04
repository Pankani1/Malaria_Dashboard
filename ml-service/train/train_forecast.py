"""
Train the Ghana Malaria Outbreak Forecasting Model.

Expected input: data/ghana_malaria_monthly.csv
Usage:
    python ml-service/train/train_forecast.py
"""

import math
from pathlib import Path
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "ghana_malaria_monthly.csv"
MODEL_OUT = Path(__file__).resolve().parent.parent / "app" / "models" / "forecast_model.joblib"


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.sort_values(["region", "year", "month"]).copy()
    
    # Cyclical seasonal features
    df["month_sin"] = np.sin(df["month"] / 12.0 * 2 * np.pi)
    df["month_cos"] = np.cos(df["month"] / 12.0 * 2 * np.pi)
    
    # Lag features per region
    df["lag_1"] = df.groupby("region")["cases"].shift(1)
    df["lag_2"] = df.groupby("region")["cases"].shift(2)
    df["lag_12"] = df.groupby("region")["cases"].shift(12)
    
    # Climate lag (rainfall affects mosquito breeding 1 month later)
    df["rain_lag_1"] = df.groupby("region")["rainfall_mm"].shift(1)
    
    # Categorical encoding for regions
    df["region_cat"] = df["region"].astype("category")
    df["region_code"] = df["region_cat"].cat.codes
    
    # Region dictionary mapping
    region_mapping = dict(enumerate(df["region_cat"].cat.categories))
    
    return df.dropna(), region_mapping


def main():
    if not DATA_PATH.exists():
        print(f"Data file not found at {DATA_PATH}. Run python data/generate_datasets.py first.")
        return

    df_raw = pd.read_csv(DATA_PATH)
    df, region_mapping = build_features(df_raw)

    feature_cols = [
        "month", 
        "month_sin", 
        "month_cos", 
        "rainfall_mm", 
        "temp_c", 
        "rain_lag_1",
        "lag_1", 
        "lag_2", 
        "lag_12", 
        "region_code"
    ]
    
    X = df[feature_cols]
    y = df["cases"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, shuffle=False)

    model = GradientBoostingRegressor(n_estimators=150, learning_rate=0.08, max_depth=5, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = math.sqrt(mean_squared_error(y_test, y_pred))

    print("--- Model Evaluation ---")
    print(f"R^2 Score: {r2:.4f}")
    print(f"MAE:       {mae:.1f}")
    print(f"RMSE:      {rmse:.1f}")

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    
    # Save both model and feature metadata
    payload = {
        "model": model,
        "feature_cols": feature_cols,
        "region_mapping": region_mapping,
        "metrics": {"r2": r2, "mae": mae, "rmse": rmse}
    }
    
    joblib.dump(payload, MODEL_OUT)
    print(f"Forecast model successfully saved to {MODEL_OUT}")


if __name__ == "__main__":
    main()
