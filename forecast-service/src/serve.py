"""HTTP forecast service for the solar dashboard.

  uvicorn serve:app --app-dir src --host 127.0.0.1 --port 8000

  GET /health                    -> model version and test metrics
  GET /forecast?lat=..&lon=..    -> next 24 h, kW per kWp, hourly (UTC)
  POST /forecast {lat, lon, hourly} -> same, using Open-Meteo weather the caller fetched
                                    (avoids Open-Meteo rate limits on shared hosting IPs)
  GET /weather-request?lat=..&lon=.. -> the Open-Meteo request to make for POST /forecast

Env: MODEL_BUNDLE, POWER_REGRESSOR (default: Hyderabad transformer + regressor).
Results are cached per location for the current UTC hour, because inputs only
change when Open-Meteo publishes a new hour.
"""
import os
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field

from live import OPEN_METEO_URL, WEATHER_MODEL, WEATHER_VARS, Forecaster, OutsideRegionError, WeatherUnavailableError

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


@app.get("/weather-request")
def weather_request(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    s = forecaster.site
    return {"url": OPEN_METEO_URL, "params": {
        "latitude": lat, "longitude": lon, "hourly": ",".join(WEATHER_VARS),
        "tilt": s["tilt"], "azimuth": s["azimuth"], "wind_speed_unit": "ms",
        "models": WEATHER_MODEL, "past_days": 4, "forecast_days": 3, "timezone": "UTC"}}


class ForecastRequest(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    hourly: dict[str, list]


@app.post("/forecast")
def forecast_with_weather(body: ForecastRequest):
    return _forecast(body.lat, body.lon, body.hourly)


@app.get("/forecast")
def forecast(lat: float = Query(..., ge=-90, le=90), lon: float = Query(..., ge=-180, le=180)):
    return _forecast(lat, lon, None)


def _forecast(lat: float, lon: float, hourly: dict | None):
    now = datetime.now(timezone.utc)
    key = (round(lat, 2), round(lon, 2), now.strftime("%Y-%m-%dT%H"))
    if key in _cache:
        return _cache[key]
    try:
        result = forecaster.predict(lat, lon, now, hourly)
    except OutsideRegionError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except WeatherUnavailableError as e:
        raise HTTPException(status_code=503, detail=str(e))
    if len(_cache) > 512:
        _cache.clear()
    _cache[key] = result
    return result
