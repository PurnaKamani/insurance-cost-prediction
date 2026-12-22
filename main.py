from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "insurance_model.pkl"
SCALER_PATH = BASE_DIR / "scaler.pkl"
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"

DATASET_AVERAGE_CHARGE = 13270.42
SCALER_COLUMNS = ["age", "bmi", "children"]
MODEL_METRICS = {
    "r2": 0.8682,
    "mae": 2586.96,
    "rmse": 4735.49,
}

model = joblib.load(MODEL_PATH)
scaler = joblib.load(SCALER_PATH)
EXPECTED_FEATURES = list(model.feature_names_in_)

app = FastAPI(
    title="Medical Insurance Cost Predictor",
    version="1.0.0",
    description="Single-service FastAPI + React app powered by GradientBoostingRegressor.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionRequest(BaseModel):
    age: int = Field(..., ge=18, le=100, description="Age in years (18-100)")
    sex: Literal["male", "female"]
    bmi: float = Field(..., ge=10.0, le=70.0, description="Body Mass Index")
    children: int = Field(..., ge=0, le=10, description="Number of dependents")
    smoker: bool
    region: Literal["northeast", "northwest", "southeast", "southwest"]

    @field_validator("sex", "region", mode="before")
    @classmethod
    def normalize_lowercase(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().lower()
        return v

    @field_validator("smoker", mode="before")
    @classmethod
    def parse_smoker(cls, v):
        if isinstance(v, str):
            normalized = v.strip().lower()
            if normalized in {"yes", "true", "1"}:
                return True
            if normalized in {"no", "false", "0"}:
                return False
        return v


class PredictionResponse(BaseModel):
    annual_charge: float
    monthly_charge: float
    risk_tier: Literal["Low", "Moderate", "High"]
    dataset_average: float
    delta_vs_average_pct: float
    bmi_category: str
    model_metrics: dict[str, float]


def classify_bmi(bmi: float) -> str:
    if bmi <= 18.5:
        return "Underweight"
    if bmi <= 24.9:
        return "Normal"
    if bmi <= 29.9:
        return "Overweight"
    return "Obese"


def classify_risk(annual_charge: float) -> Literal["Low", "Moderate", "High"]:
    if annual_charge < 10000:
        return "Low"
    if annual_charge < 25000:
        return "Moderate"
    return "High"


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/predict", response_model=PredictionResponse)
def predict_insurance_cost(payload: PredictionRequest) -> PredictionResponse:
    scaled_input = pd.DataFrame(
        [
            {
                "age": float(payload.age),
                "bmi": float(payload.bmi),
                "children": float(payload.children),
            }
        ],
        columns=SCALER_COLUMNS,
    )
    scaled_age, scaled_bmi, scaled_children = scaler.transform(scaled_input)[0]

    feature_values = {
        "age": float(scaled_age),
        "is_female": 1 if payload.sex == "female" else 0,
        "bmi": float(scaled_bmi),
        "children": float(scaled_children),
        "is_smoker": 1 if payload.smoker else 0,
        "region_southeast": 1 if payload.region == "southeast" else 0,
        "bmi_category_Obese": 1 if payload.bmi > 29.9 else 0,
    }

    features_df = pd.DataFrame(
        [[feature_values[col] for col in EXPECTED_FEATURES]],
        columns=EXPECTED_FEATURES,
    )

    predicted_annual = max(0.0, float(model.predict(features_df)[0]))
    annual_charge = round(predicted_annual, 2)
    monthly_charge = round(predicted_annual / 12.0, 2)
    delta_pct = round(
        ((annual_charge - DATASET_AVERAGE_CHARGE) / DATASET_AVERAGE_CHARGE) * 100.0, 1
    )

    return PredictionResponse(
        annual_charge=annual_charge,
        monthly_charge=monthly_charge,
        risk_tier=classify_risk(annual_charge),
        dataset_average=DATASET_AVERAGE_CHARGE,
        delta_vs_average_pct=delta_pct,
        bmi_category=classify_bmi(payload.bmi),
        model_metrics=MODEL_METRICS,
    )


if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/", include_in_schema=False)
    def serve_index() -> FileResponse:
        return FileResponse(FRONTEND_DIST / "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")

        candidate = (FRONTEND_DIST / full_path).resolve()
        try:
            candidate.relative_to(FRONTEND_DIST.resolve())
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Not found") from exc

        if candidate.is_file():
            return FileResponse(candidate)

        return FileResponse(FRONTEND_DIST / "index.html")
