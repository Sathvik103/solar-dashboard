"""HTTP forecast service for the solar dashboard.

  uvicorn serve:app --app-dir src --host 127.0.0.1 --port 8000

  GET /health                    -> model version and test metrics
  GET /forecast?lat=..&lon=..    -> next 24 h, kW per kWp, hourly (UTC)

Env: MODEL_BUNDLE, POWER_REGRESSOR (default: Hyderabad transformer + regressor).
Results are cached per location for the current UTC hour, because inputs only
change when Open-Meteo publishes a new hour.
"""
import os
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query

from live import Forecaster, OutsideRegionError, WeatherUnavailableError

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = Path(os.environ.get("MODEL_BUNDLE", ROOT / "models" / "hyderabad_transformer_fcst.bundle.pt"))
REGRESSOR = Path(os.environ.get("POWER_REGRESSOR", ROOT / "models" / "hyderabad_p_from_weather.joblib"))

forecaster = Forecaster(BUNDLE, REGRESSOR)
app = FastAPI(title="Solar forecast service", version=forecaster.cfg["model_version"])
_cache: dict[tuple, dict] = {}


@app.get("/health")
def health():
    c = forecaster.cfg
    return {"status": "ok", "model_version": c["model_version"], "site": c["site"], "metrics": c["metrics"]}


@app.get("/forecast")
def forecast(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    now = datetime.now(timezone.utc)
    key = (round(lat, 2), round(lon, 2), now.strftime("%Y-%m-%dT%H"))
    if key in _cache:
        return _cache[key]
    try:
        result = forecaster.predict(lat, lon, now)
    except OutsideRegionError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except WeatherUnavailableError as e:
        raise HTTPException(status_code=503, detail=str(e))
    if len(_cache) > 512:
        _cache.clear()
    _cache[key] = result
    return result
