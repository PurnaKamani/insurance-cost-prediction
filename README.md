# Medical Insurance Cost Predictor

A machine learning web application that predicts annual medical insurance charges based on personal and health attributes, powered by a **Gradient Boosting Regressor** ($R^2 = 0.8682$).

**Live Demo:** [Medical Insurance Cost Predictor](https://medical-insurance-cost-predictor-1h4x.onrender.com)

## Project Overview
This project explores how demographic and lifestyle factors influence medical insurance costs, trains and compares multiple regression models, and deploys the best-performing model with an interactive web interface.

## Dataset
- **Source:** Medical Cost Personal Dataset (`insurance.csv`)
- **Size:** 1,337 rows (after cleaning/deduplication)
- **Target Variable:** `charges` (annual individual medical costs billed by health insurance)
- **Features (7 engineered/selected columns):**
  - `age` — Age of the primary beneficiary
  - `sex` — Gender (encoded)
  - `bmi` — Body Mass Index
  - `children` — Number of dependents covered
  - `smoker` — Smoking status (encoded)
  - `region` — Residential area in the US (encoded)

## Model Comparison

| Model | $R^2$ Score | MAE | RMSE |
| :--- | :---: | :---: | :---: |
| **Gradient Boosting** | **0.8682** | **2586.96** | **4735.49** |
| Random Forest | 0.8512 | 2733.05 | 5030.21 |
| Lasso | 0.7737 | 4289.72 | 6204.49 |
| Linear Regression | 0.7737 | 4290.30 | 6203.93 |
| Ridge | 0.7728 | 4295.17 | 6217.26 |
| Decision Tree | 0.7052 | 3494.43 | 7080.83 |

## Project Structure
- `insurance_model.ipynb` — EDA, preprocessing, model training, comparison, and export
- `insurance_model.pkl` — Saved Gradient Boosting model (`joblib`)
- `backend/` — FastAPI server serving predictions
- `frontend/` — React + Tailwind + Three.js web interface

## Run Locally
1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-folder>
