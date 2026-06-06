# Global Land Valuation Predictor

This project is now an advanced full-stack land valuation demo with:

- a TypeScript Express backend
- a richer land-value estimation engine
- server-side geocoding
- nearest-market anchor calibration
- a trained ONNX regression model blended into runtime predictions
- real public sales-data download and training scripts
- a map and parcel search UI
- a React dashboard for parcel inputs and valuation reports
- optional Bing-powered market insight snippets
- deploy-ready Render and Docker configs

## Important reality check

No model can accurately predict land value everywhere in the world without strong local transaction data, parcel records, zoning records, GIS layers, and market comparables for each region.

This project is therefore **global-ready**, not globally perfect. It now produces:

- a location-aware estimate
- geocoded coordinates when an address-like query is provided
- nearest-market calibration metadata
- ML model contribution details
- price per square foot
- a valuation band
- a confidence score
- factor breakdown and assumptions

## Real datasets and model

The project now includes scripts that pull from official public property datasets:

- NYC Department of Finance rolling sales files
- HM Land Registry Price Paid Data

Training assets live in `backend/ml/`. The generated runtime artifacts are:

- `backend/models/land_value_model.onnx`
- `backend/models/model_metadata.json`
- `backend/models/training_metrics.json`

Current sample training metrics from the generated model:

- rows: `22002`
- MAE: `1613745.38`
- R2: `0.4139`

The ONNX model is trained on real NYC rolling-sales rows and the UK dataset is currently used to enrich market-summary calibration. That means the ML portion is real, but still biased toward the data sources we currently ingest.

## Backend inputs

The prediction API now accepts richer land-specific fields such as:

- `location`, `country`, `city`, `region`
- `landAreaSqft`, `frontageFt`, `depthFt`
- `zoning`, `roadAccess`, `utilityLevel`
- `terrainGrade`, `floodRisk`
- `crimeIndex`, `schoolScore`, `transitScore`
- `demandIndex`, `populationGrowthPct`
- `distanceToCityCenterKm`, `nearbyProjectsScore`

## Run locally

### From the repo root

```bash
npm run install:all
npm run build
```

### Train the ML model

```bash
cd backend
py -3.11 -m venv .venv311
.\.venv311\Scripts\python -m pip install -r ml\requirements.txt
.\.venv311\Scripts\python ml\train_land_model.py
```

Or from the repo root after the venv exists:

```bash
npm run train:model
```

### Backend

```bash
cd backend
npm install
npm run build
npm run dev
```

Backend runs on `http://localhost:5000`.

### Frontend

```bash
cd frontend
npm install
npm run build
npm start
```

Frontend uses `REACT_APP_BACKEND_URL` if provided, otherwise it defaults to `http://localhost:5000/api`.

## Deployment

This repo now includes:

- `render.yaml` for Render deployment
- `backend/Dockerfile`
- `frontend/Dockerfile`

Typical Render flow:

1. Push this repo to GitHub.
2. Create a new Blueprint in Render from the repository.
3. Set `BING_API_KEY` if you want live market articles.
4. Update `REACT_APP_BACKEND_URL` to your deployed backend URL if you change service names.

## Example API request

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "location":"Bengaluru",
    "country":"India",
    "city":"Bengaluru",
    "region":"Karnataka",
    "landAreaSqft":4800,
    "frontageFt":48,
    "depthFt":100,
    "zoning":"residential",
    "roadAccess":"arterial",
    "utilityLevel":"full",
    "terrainGrade":2,
    "floodRisk":"low",
    "crimeIndex":3,
    "schoolScore":8,
    "transitScore":7,
    "demandIndex":8,
    "populationGrowthPct":3.8,
    "distanceToCityCenterKm":9,
    "nearbyProjectsScore":7
  }'
```

## Next step for truly higher accuracy

To move this from a strong demo to a serious valuation platform, the next upgrades should be:

- ingest real parcel sales and listing datasets by country
- enrich geocoded parcels with GIS layers
- train market-specific ML models instead of relying mainly on NYC-trained regression plus calibrated heuristics
- add comparable-sales retrieval
- support local currency conversion and calibration per market
- add model monitoring and evaluation data by region
