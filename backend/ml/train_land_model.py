from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Dict, List

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.linear_model import Ridge
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType

from download_real_datasets import RAW_DIR, main as download_datasets


PROJECT_ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = PROJECT_ROOT / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = MODEL_DIR / "land_value_model.onnx"
METADATA_PATH = MODEL_DIR / "model_metadata.json"
METRICS_PATH = MODEL_DIR / "training_metrics.json"

BOROUGH_COORDS = {
    "manhattan": (40.7831, -73.9712),
    "bronx": (40.8448, -73.8648),
    "brooklyn": (40.6782, -73.9442),
    "queens": (40.7282, -73.7949),
    "staten island": (40.5795, -74.1502),
}

ZONE_MAP = {
    "A": "residential",
    "B": "residential",
    "C": "commercial",
    "D": "commercial",
    "E": "commercial",
    "F": "industrial",
    "G": "industrial",
    "H": "hospitality",
    "I": "mixed_use",
    "J": "mixed_use",
    "K": "mixed_use",
    "L": "residential",
    "M": "industrial",
    "N": "hospitality",
    "O": "commercial",
    "P": "commercial",
    "Q": "commercial",
    "R": "residential",
    "S": "residential",
    "T": "mixed_use",
    "U": "residential",
    "V": "residential",
    "W": "mixed_use",
    "Y": "mixed_use",
    "Z": "mixed_use",
}

HMLR_COLUMNS = [
    "transaction_id",
    "price",
    "transfer_date",
    "postcode",
    "property_type",
    "old_new",
    "duration",
    "paon",
    "saon",
    "street",
    "locality",
    "town_city",
    "district",
    "county",
    "ppd_category",
    "record_status",
]


def load_nyc_transactions(limit_per_file: int = 8000) -> pd.DataFrame:
    frames: List[pd.DataFrame] = []

    for filename in RAW_DIR.glob("nyc_*.xlsx"):
        borough_key = filename.stem.replace("nyc_", "").replace("_", " ")
        lat, lon = BOROUGH_COORDS[borough_key]
        df = pd.read_excel(filename, engine="openpyxl", header=4)
        df.columns = [str(column).strip().lower().replace(" ", "_") for column in df.columns]
        required = {"sale_price", "land_square_feet", "gross_square_feet", "building_class_category"}
        if not required.issubset(set(df.columns)):
            continue

        df = df[list(required)].copy()
        df["borough"] = borough_key.title()
        df["latitude"] = lat
        df["longitude"] = lon
        df["country"] = "United States"
        df["source"] = "NYC Rolling Sales"
        df["sale_price"] = pd.to_numeric(df["sale_price"], errors="coerce")
        df["land_square_feet"] = pd.to_numeric(df["land_square_feet"], errors="coerce")
        df["gross_square_feet"] = pd.to_numeric(df["gross_square_feet"], errors="coerce")
        df = df[
            (df["sale_price"] > 10000)
            & (df["land_square_feet"] > 250)
            & (df["gross_square_feet"] > 0)
        ]
        df["zoning"] = df["building_class_category"].astype(str).str[0].map(ZONE_MAP).fillna("residential")
        frames.append(df.head(limit_per_file))

    if not frames:
        raise RuntimeError("No NYC rolling sales files were found or parsed.")

    return pd.concat(frames, ignore_index=True)


def load_hmlr_market_summary(limit_rows: int = 100000) -> Dict[str, Dict[str, float | str | int]]:
    filename = RAW_DIR / "uk_price_paid_2025.csv"
    if not filename.exists():
        return {}

    df = pd.read_csv(
        filename,
        names=HMLR_COLUMNS,
        header=None,
        nrows=limit_rows,
        low_memory=False,
    )
    df["price"] = pd.to_numeric(df["price"], errors="coerce")
    df = df[(df["price"] > 10000) & df["town_city"].notna()]

    grouped = (
        df.groupby(["town_city", "district", "county"], dropna=False)["price"]
        .median()
        .reset_index()
        .sort_values("price", ascending=False)
        .head(250)
    )

    summary: Dict[str, Dict[str, float | str | int]] = {}
    for _, row in grouped.iterrows():
        key = f"{str(row['town_city']).strip().lower()}, united kingdom"
        summary[key] = {
            "city": str(row["town_city"]).strip(),
            "region": str(row["district"]).strip() if pd.notna(row["district"]) else "",
            "country": "United Kingdom",
            "medianSalePrice": round(float(row["price"])),
        }

    return summary


def encode_features(df: pd.DataFrame) -> tuple[np.ndarray, Dict[str, List[str]]]:
    countries = sorted(df["country"].astype(str).unique().tolist())
    boroughs = sorted(df["borough"].astype(str).unique().tolist())
    zonings = sorted(df["zoning"].astype(str).unique().tolist())

    feature_rows = []
    for _, row in df.iterrows():
        land_area = max(float(row["land_square_feet"]), 1.0)
        gross_area = max(float(row["gross_square_feet"]), 1.0)

        month_sin = math.sin(2 * math.pi * 6 / 12)
        month_cos = math.cos(2 * math.pi * 6 / 12)

        vector = [
            math.log1p(land_area),
            math.log1p(gross_area),
            float(row["latitude"]),
            float(row["longitude"]),
            land_area / gross_area,
            month_sin,
            month_cos,
        ]
        vector.extend(1.0 if row["country"] == item else 0.0 for item in countries)
        vector.extend(1.0 if row["borough"] == item else 0.0 for item in boroughs)
        vector.extend(1.0 if row["zoning"] == item else 0.0 for item in zonings)
        feature_rows.append(vector)

    schema = {
        "countries": countries,
        "boroughs": boroughs,
        "zonings": zonings,
    }

    return np.asarray(feature_rows, dtype=np.float32), schema


def main() -> None:
    download_datasets()

    nyc_df = load_nyc_transactions()
    X, schema = encode_features(nyc_df)
    y = np.log1p(nyc_df["sale_price"].to_numpy(dtype=np.float32))

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = Ridge(
        random_state=42,
        alpha=1.5,
    )
    model.fit(X_train, y_train)

    predictions = np.expm1(model.predict(X_test))
    actual = np.expm1(y_test)

    mae = float(mean_absolute_error(actual, predictions))
    r2 = float(r2_score(y_test, model.predict(X_test)))

    onnx_model = convert_sklearn(
        model,
        initial_types=[("input", FloatTensorType([None, X.shape[1]]))],
        target_opset=15,
    )
    MODEL_PATH.write_bytes(onnx_model.SerializeToString())

    metadata = {
        "featureCount": int(X.shape[1]),
        "schema": schema,
        "marketSummary": load_hmlr_market_summary(),
        "trainingSource": "NYC rolling sales with UK market summary enrichment",
    }
    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    METRICS_PATH.write_text(
        json.dumps(
            {
                "rows": int(len(nyc_df)),
                "mae": round(mae, 2),
                "r2": round(r2, 4),
                "modelPath": str(MODEL_PATH.name),
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    print(f"Saved model to {MODEL_PATH}")
    print(f"Saved metadata to {METADATA_PATH}")
    print(f"Rows: {len(nyc_df)} | MAE: {mae:.2f} | R2: {r2:.4f}")


if __name__ == "__main__":
    main()
