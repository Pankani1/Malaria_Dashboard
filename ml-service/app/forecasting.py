"""
Monthly case forecasting with a time-ordered evaluation.

Candidates are compared by rolling-origin backtest: at each origin a model sees only
earlier months, then predicts the next `horizon` months. The model with the lowest MAE
on the validation window is chosen; its metrics are reported on the later test window,
which played no part in the choice. Intervals are empirical error quantiles.

Features are past case counts and calendar month only, so nothing from the future
(including rainfall that would not yet be known) can leak into a forecast.
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge

LAGS = (1, 2, 3, 12)
VALIDATION_MONTHS = 24
TEST_MONTHS = 12
MIN_TRAIN_MONTHS = 36
INTERVAL_LEVEL = 0.8


def monthly_series(df: pd.DataFrame, region: str) -> pd.Series:
    """Monthly case totals for one region, or all regions for 'All Ghana'."""
    if region not in ("All Ghana", "Ghana", "Nationwide"):
        df = df[df["region"] == region]
        if df.empty:
            raise ValueError(f"Unknown region: {region}")
    s = df.groupby("date")["cases"].sum()
    s.index = pd.PeriodIndex(s.index, freq="M")
    s = s.sort_index()
    if len(s) != len(pd.period_range(s.index[0], s.index[-1], freq="M")):
        raise ValueError("Series has missing months; fill or flag them before forecasting")
    return s.astype(float)


def _row(values, period) -> list[float]:
    angle = 2 * np.pi * period.month / 12
    return [values[-lag] for lag in LAGS] + [np.sin(angle), np.cos(angle)]


def seasonal_naive(train: pd.Series, horizon: int) -> np.ndarray:
    """Repeat the value from the same month in the last observed year."""
    last_year = train.values[-12:]
    return np.array([last_year[i % 12] for i in range(horizon)])


def _recursive(make_model):
    def predict(train: pd.Series, horizon: int) -> np.ndarray:
        values = list(train.values)
        start = max(LAGS)
        X = [_row(values[:i], train.index[i]) for i in range(start, len(values))]
        model = make_model().fit(X, values[start:])
        period, out = train.index[-1], []
        for _ in range(horizon):
            period += 1
            y = max(0.0, float(model.predict([_row(values, period)])[0]))
            values.append(y)
            out.append(y)
        return np.array(out)
    return predict


MODELS = {
    "SeasonalNaive": seasonal_naive,
    "RidgeLags": _recursive(lambda: Ridge(alpha=1.0)),
    "GradientBoosting": _recursive(lambda: GradientBoostingRegressor(
        n_estimators=100, learning_rate=0.05, max_depth=2, random_state=42)),
}


def backtest(series: pd.Series, predict, start: int, end: int, horizon: int):
    """(actual, predicted) arrays of shape (origins, horizon); NaN beyond `end`."""
    actual = np.full((end - start, horizon), np.nan)
    predicted = actual.copy()
    for row, origin in enumerate(range(start, end)):
        steps = min(horizon, end - origin)
        predicted[row, :steps] = predict(series.iloc[:origin], steps)
        actual[row, :steps] = series.values[origin:origin + steps]
    return actual, predicted


def _metrics(actual, predicted) -> dict:
    mask = ~np.isnan(actual)
    a, p = actual[mask], predicted[mask]
    err = a - p
    nonzero = a != 0
    return {
        "mae": round(float(np.mean(np.abs(err))), 1),
        "rmse": round(float(np.sqrt(np.mean(err ** 2))), 1),
        "mape": round(float(np.mean(np.abs(err[nonzero] / a[nonzero])) * 100), 1) if nonzero.any() else None,
    }


def forecast_series(series: pd.Series, horizon: int) -> dict:
    n = len(series)
    test_start = n - TEST_MONTHS
    val_start = test_start - VALIDATION_MONTHS
    if val_start < MIN_TRAIN_MONTHS:
        raise ValueError(f"Need at least {MIN_TRAIN_MONTHS + VALIDATION_MONTHS + TEST_MONTHS} months of data")

    runs = {name: backtest(series, fn, val_start, test_start, horizon) for name, fn in MODELS.items()}
    validation = {name: _metrics(*run) for name, run in runs.items()}
    chosen = min(validation, key=lambda name: validation[name]["mae"])

    # Interval half-width per step from validation errors; steps never scored reuse the last one.
    actual, predicted = runs[chosen]
    abs_err = np.abs(actual - predicted)
    widths: list[float] = []
    for step in range(horizon):
        column = abs_err[:, step][~np.isnan(abs_err[:, step])]
        q = float(np.quantile(column, INTERVAL_LEVEL)) if len(column) else 0.0
        widths.append(max(q, widths[-1] if widths else 0.0))

    test_actual, test_pred = backtest(series, MODELS[chosen], test_start, n, horizon)
    scored = ~np.isnan(test_actual)
    inside = np.abs(test_actual - test_pred) <= np.array(widths)
    coverage = round(float(inside[scored].mean()), 2)

    point = MODELS[chosen](series, horizon)
    return {
        "model": chosen,
        "training_period": f"{series.index[0]} to {series.index[-1]}",
        "metrics": {
            "test": _metrics(test_actual, test_pred),
            "test_period": f"{series.index[test_start]} to {series.index[-1]}",
            "validation_mae_by_model": {k: v["mae"] for k, v in validation.items()},
            "interval_level": INTERVAL_LEVEL,
            "interval_test_coverage": coverage,
        },
        "forecast": [
            {
                "date": str(series.index[-1] + i + 1),
                "predictedCases": int(round(point[i])),
                "lower": int(round(max(0.0, point[i] - widths[i]))),
                "upper": int(round(point[i] + widths[i])),
            }
            for i in range(horizon)
        ],
    }
