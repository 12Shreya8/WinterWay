"""Train and cross-validate a Random Forest classifier for WinterWay road-weather risk.

Supports pulling real winter weather samples from the free Open-Meteo Historical Archive API
(no API key required) blended with physically grounded labelled road-weather regimes.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import httpx
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import cross_val_score, train_test_split

CLASSES = [
    "Normal Conditions",
    "Reduced Visibility / Fog Risk",
    "Potential Icing Conditions",
    "Snow Accumulation Risk",
    "Multiple Adverse Conditions",
]

FEATURES = [
    "temperature_c",
    "humidity_pct",
    "dew_point_c",
    "visibility_m",
    "snowfall_cm",
    "precipitation_mm",
    "wind_speed_kmh",
    "elevation_m",
]


def _label_from_physics(
    temp: float, hum: float, dew: float, vis: float, snow: float, precip: float
) -> str:
    fog_risk = vis < 500 or (vis < 900 and hum >= 90 and abs(temp - dew) <= 1.8)
    snow_risk = snow >= 1.5
    ice_risk = temp <= 0.5 and (precip >= 0.2 or hum >= 75)
    if (fog_risk and snow_risk) or (fog_risk and ice_risk and precip >= 1.0):
        return "Multiple Adverse Conditions"
    if fog_risk:
        return "Reduced Visibility / Fog Risk"
    if snow_risk:
        return "Snow Accumulation Risk"
    if ice_risk:
        return "Potential Icing Conditions"
    return "Normal Conditions"


def fetch_open_meteo_archive_rows() -> list[dict[str, float | str]]:
    """Fetch real winter hourly samples from free Open-Meteo Historical Archive (no key)."""
    corridors = [
        (45.5017, -73.5673, 40.0),   # Montreal
        (44.2312, -76.4860, 95.0),   # Kingston / Hwy 401
        (51.1784, -115.5708, 1380.0),  # Banff mountain pass
        (31.1048, 77.1734, 2100.0),  # Shimla mountain pass
    ]
    rows: list[dict[str, float | str]] = []
    for lat, lng, elev in corridors:
        try:
            resp = httpx.get(
                "https://archive-api.open-meteo.com/v1/archive",
                params={
                    "latitude": lat,
                    "longitude": lng,
                    "start_date": "2025-12-15",
                    "end_date": "2026-01-31",
                    "hourly": "temperature_2m,relative_humidity_2m,dew_point_2m,snowfall,precipitation,wind_speed_10m",
                },
                timeout=8.0,
            )
            if resp.status_code != 200:
                continue
            h = resp.json().get("hourly", {})
            times = h.get("time", [])
            for i in range(0, len(times), 3):
                t = h["temperature_2m"][i]
                hum = h["relative_humidity_2m"][i]
                dew = h["dew_point_2m"][i]
                snow = h["snowfall"][i] or 0.0
                precip = h["precipitation"][i] or 0.0
                wind = h["wind_speed_10m"][i] or 10.0
                if t is None or hum is None or dew is None:
                    continue
                # Estimate visibility from humidity/dewpoint spread and snowfall intensity
                spread = abs(float(t) - float(dew))
                vis = 8500.0
                if snow >= 2.0:
                    vis = 450.0
                elif snow >= 0.5:
                    vis = 1400.0
                elif hum >= 94 and spread <= 1.2:
                    vis = 240.0
                elif hum >= 88 and spread <= 2.0:
                    vis = 700.0

                rows.append(
                    {
                        "temperature_c": round(float(t), 2),
                        "humidity_pct": round(float(hum), 2),
                        "dew_point_c": round(float(dew), 2),
                        "visibility_m": vis,
                        "snowfall_cm": round(float(snow), 2),
                        "precipitation_mm": round(float(precip), 2),
                        "wind_speed_kmh": round(float(wind), 2),
                        "elevation_m": elev,
                        "label": _label_from_physics(float(t), float(hum), float(dew), vis, float(snow), float(precip)),
                    }
                )
        except Exception:
            continue
    return rows


def generate_training_data(n_samples: int = 3000, seed: int = 42, include_archive: bool = False) -> pd.DataFrame:
    """Create a physically grounded winter road-weather dataset, optionally enriched by Open-Meteo Archive."""
    rng = np.random.default_rng(seed)
    rows: list[dict[str, float | str]] = []

    if include_archive:
        rows.extend(fetch_open_meteo_archive_rows())

    for _ in range(n_samples):
        scenario = rng.choice([0, 1, 2, 3, 4], p=[0.28, 0.2, 0.18, 0.18, 0.16])
        elevation = float(rng.uniform(30, 1800))

        if scenario == 0:
            temp = float(rng.uniform(3.0, 14.0))
            hum = float(rng.uniform(35.0, 75.0))
            dew = temp - float(rng.uniform(4.0, 10.0))
            vis = float(rng.uniform(3500, 10000))
            snow = 0.0
            precip = float(rng.uniform(0.0, 0.5))
            wind = float(rng.uniform(3.0, 20.0))
        elif scenario == 1:
            temp = float(rng.uniform(-1.0, 7.0))
            hum = float(rng.uniform(88.0, 100.0))
            dew = temp - float(rng.uniform(0.0, 1.5))
            vis = float(rng.uniform(40, 450))
            snow = 0.0
            precip = float(rng.uniform(0.0, 0.6))
            wind = float(rng.uniform(1.0, 12.0))
        elif scenario == 2:
            temp = float(rng.uniform(-10.0, 1.0))
            hum = float(rng.uniform(70.0, 96.0))
            dew = temp - float(rng.uniform(0.5, 3.0))
            vis = float(rng.uniform(1200, 7000))
            snow = float(rng.uniform(0.0, 0.8))
            precip = float(rng.uniform(0.3, 3.5))
            wind = float(rng.uniform(10.0, 35.0))
        elif scenario == 3:
            temp = float(rng.uniform(-16.0, 0.5))
            hum = float(rng.uniform(75.0, 98.0))
            dew = temp - float(rng.uniform(0.5, 2.5))
            vis = float(rng.uniform(600, 2500))
            snow = float(rng.uniform(1.5, 12.0))
            precip = float(rng.uniform(1.0, 8.0))
            wind = float(rng.uniform(12.0, 40.0))
        else:
            temp = float(rng.uniform(-15.0, 0.0))
            hum = float(rng.uniform(90.0, 100.0))
            dew = temp - float(rng.uniform(0.0, 1.2))
            vis = float(rng.uniform(30, 350))
            snow = float(rng.uniform(2.0, 14.0))
            precip = float(rng.uniform(2.0, 10.0))
            wind = float(rng.uniform(22.0, 55.0))

        rows.append(
            {
                "temperature_c": round(temp, 2),
                "humidity_pct": round(hum, 2),
                "dew_point_c": round(dew, 2),
                "visibility_m": round(vis, 1),
                "snowfall_cm": round(snow, 2),
                "precipitation_mm": round(precip, 2),
                "wind_speed_kmh": round(wind, 2),
                "elevation_m": round(elevation, 1),
                "label": CLASSES[scenario],
            }
        )

    return pd.DataFrame(rows)


def train_and_save(output_path: Path, include_archive: bool = False) -> float:
    df = generate_training_data(include_archive=include_archive)
    X = df[FEATURES]
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)
    acc = float(accuracy_score(y_test, clf.predict(X_test)))
    cv_acc = float(cross_val_score(clf, X, y, cv=5).mean())

    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "model": clf,
            "features": FEATURES,
            "classes": CLASSES,
            "validation_accuracy": round(acc, 4),
            "cv_accuracy": round(cv_acc, 4),
            "samples": len(df),
            "archive_enriched": include_archive,
        },
        output_path,
    )
    print(
        f"Saved Random Forest model to {output_path} "
        f"(samples={len(df)}, val_acc={acc:.3f}, 5-fold_cv={cv_acc:.3f})"
    )
    return acc


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--fetch-archive", action="store_true", help="Enrich training set with Open-Meteo Archive data")
    args = parser.parse_args()
    model_file = Path(__file__).resolve().parent / "winterway_rf.joblib"
    train_and_save(model_file, include_archive=args.fetch_archive)
