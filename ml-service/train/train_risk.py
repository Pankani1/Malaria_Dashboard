"""
Train the Ghana Malaria Regional Risk Classification Model.

Expected input: data/ghana_malaria_monthly.csv
Usage:
    python ml-service/train/train_risk.py
"""

from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score

DATA_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "ghana_malaria_monthly.csv"
MODEL_OUT = Path(__file__).resolve().parent.parent / "app" / "models" / "risk_model.joblib"


def main():
    if not DATA_PATH.exists():
        print(f"Data file not found at {DATA_PATH}. Run python data/generate_datasets.py first.")
        return

    df = pd.read_csv(DATA_PATH)
    
    # Calculate incidence rate per 100k
    df["incidence_rate"] = (df["cases"] / df["population"]) * 100000.0
    
    feature_cols = ["rainfall_mm", "temp_c", "humidity_percent", "cases", "hospitalizations", "deaths", "incidence_rate"]
    X = df[feature_cols]
    y = df["risk_level"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)

    print("--- Risk Classification Model Evaluation ---")
    print(f"Accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred))

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    
    payload = {
        "model": model,
        "feature_cols": feature_cols,
        "classes": model.classes_.tolist(),
        "accuracy": acc
    }
    
    joblib.dump(payload, MODEL_OUT)
    print(f"Risk model saved to {MODEL_OUT}")


if __name__ == "__main__":
    main()
