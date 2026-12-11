# Forecast service

FastAPI service that serves the neural 24-hour solar forecast used by the
dashboard (`ML_FORECAST_URL`). Model files are in `models/`; they were trained
outside this repo.

Run locally:

    pip install -r requirements.txt
    uvicorn serve:app --app-dir src --host 127.0.0.1 --port 8000

Endpoints: `GET /health`, `GET /forecast?lat=..&lon=..` (kW per kWp, hourly, UTC).

Deployed on Render as a Python web service with root directory
`forecast-service`, build `pip install -r requirements.txt`, and start
`uvicorn serve:app --app-dir src --host 0.0.0.0 --port $PORT`.
