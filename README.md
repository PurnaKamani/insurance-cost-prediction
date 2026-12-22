# Medical Insurance Cost Predictor

A single-deployable full-stack web application that serves a **React + Vite + Tailwind + Three.js** frontend and a **FastAPI** inference API from one container and one URL.

## Model & Preprocessing Pipeline

- **Model**: `insurance_model.pkl` (`GradientBoostingRegressor`, `R² = 0.8682`, `MAE = 2586.96`, `RMSE = 4735.49`)
- **Scaler**: `scaler.pkl` (`StandardScaler` fit on `['age', 'bmi', 'children']`)
- **Feature Vector Order** (`insurance_model.feature_names_in_`):
  `['age', 'is_female', 'bmi', 'children', 'is_smoker', 'region_southeast', 'bmi_category_Obese']`

In `POST /api/predict`, raw user inputs (`age`, `sex`, `bmi`, `children`, `smoker`, `region`) are validated, `['age', 'bmi', 'children']` are standardized via `scaler.transform()`, categorical/BMI flags are encoded (`bmi_category_Obese = 1 if bmi > 29.9 else 0`), and the resulting vector is scored by `insurance_model.predict()`.

## Project Structure

```text
.
├── main.py                  # FastAPI API + static SPA server
├── requirements.txt         # Python dependencies (pinned scikit-learn==1.6.1)
├── insurance_model.pkl      # Trained GradientBoostingRegressor
├── scaler.pkl               # Fitted StandardScaler
├── Dockerfile               # Multi-stage Node + Python production build
├── render.yaml              # Render Blueprint configuration
└── frontend/                # React + Vite + Tailwind + Framer Motion + Three.js
```

## Local Development & Production Test

### Build Frontend & Run Single Service Locally

```bash
cd frontend
npm install
npm run build
cd ..
uvicorn main:app --host 0.0.0.0 --port 8000
```

Then open `http://localhost:8000`.

### Frontend Hot-Reload Dev Mode (Optional)

Run FastAPI on port `8000` and Vite dev server on port `5173` (Vite proxies `/api/*` to `127.0.0.1:8000`):

```bash
uvicorn main:app --reload --port 8000
cd frontend && npm run dev
```

## Deploy as a Single Service

### Option 1: Render (Blueprint / Docker)

1. Push this repository to GitHub or GitLab.
2. In the Render dashboard, click **New + → Blueprint** (or **New + → Web Service**).
3. Connect your repository. Render will automatically detect `render.yaml` and `Dockerfile`.
4. Click **Apply** / **Create Web Service**. Render builds the React frontend and FastAPI backend in one container and exposes a single live URL.

### Option 2: Railway (Dockerfile)

1. Push this repository to GitHub.
2. In Railway, click **New Project → Deploy from GitHub repo** and select this repository.
3. Railway automatically detects the root `Dockerfile` and injects `PORT`.
4. Once deployed, generate a public domain under **Settings → Networking**.
