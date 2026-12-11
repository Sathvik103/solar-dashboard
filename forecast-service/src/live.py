"""Live next-24-hour forecast from an exported model bundle.

Builds the same features the model was trained on, from live Open-Meteo data:

  past 72 h   G_i, T2m, WS10m, cloud_cover, rh   Open-Meteo (ECMWF IFS 0.25°), recent hours
              P                                  reconstructed from G_i, T2m, WS10m with the
                                                 exported regressor (meters only log daily totals)
              hour/day-of-year encodings, H_sun  computed (NOAA solar position, PVGIS convention)
  next 24 h   ghi_f, cc_f, t2m_f                 ECMWF IFS forecast, the model the training-time
                                                 forecast errors were measured on

Timestamps follow training: UTC hour starts. Open-Meteo radiation at hour h is the
mean over (h-1, h], so it is shifted by -1 h to line up with PVGIS hours.
"""
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import requests
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from models import build_model  # noqa: E402
from solar_position import pvgis_h_sun  # noqa: E402

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
WEATHER_MODEL = "ecmwf_ifs025"
WEATHER_VARS = ("temperature_2m", "relative_humidity_2m", "cloud_cover", "wind_speed_10m",
                "shortwave_radiation", "global_tilted_irradiance")


class OutsideRegionError(ValueError):
    pass


class WeatherUnavailableError(RuntimeError):
    pass


def haversine_km(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(a))


class Forecaster:
    def __init__(self, bundle_path: Path, power_regressor_path: Path, max_distance_km=350):
        bundle = torch.load(bundle_path, map_location="cpu", weights_only=False)
        self.cfg = bundle["config"]
        c = self.cfg
        self.model = build_model(c["architecture"], len(c["past_cols"]), len(c["fut_cols"]),
                                 c["lookback"], c["horizon"])
        self.model.load_state_dict(bundle["state_dict"])
        self.model.eval()
        reg = joblib.load(power_regressor_path)
        self.power_reg, self.power_features, self.power_reg_test = reg["model"], reg["features"], reg["test"]
        self.mu = pd.Series(c["mu"])
        self.sd = pd.Series(c["sd"])
        self.max_distance_km = max_distance_km

    @property
    def site(self):
        return self.cfg["site"]

    def fetch_weather(self, lat, lon) -> pd.DataFrame:
        params = {
            "latitude": lat, "longitude": lon,
            "hourly": ",".join(WEATHER_VARS),
            "tilt": self.site["tilt"], "azimuth": self.site["azimuth"],
            "wind_speed_unit": "ms", "models": WEATHER_MODEL,
            "past_days": 4, "forecast_days": 3, "timezone": "UTC",
        }
        try:
            r = requests.get(OPEN_METEO_URL, params=params, timeout=15)
            r.raise_for_status()
            h = r.json()["hourly"]
        except (requests.RequestException, KeyError, ValueError) as e:
            raise WeatherUnavailableError(f"Open-Meteo request failed: {e}") from e
        return self.weather_frame(h)

    @staticmethod
    def weather_frame(hourly: dict) -> pd.DataFrame:
        """Open-Meteo's `hourly` block (UTC times) as a float frame indexed by time."""
        missing = [k for k in ("time", *WEATHER_VARS) if k not in hourly]
        if missing:
            raise WeatherUnavailableError(f"Weather is missing {', '.join(missing)}")
        try:
            df = pd.DataFrame({k: hourly[k] for k in ("time", *WEATHER_VARS)})
            df["time"] = pd.to_datetime(df["time"])
            return df.set_index("time").astype(float)
        except (ValueError, TypeError) as e:
            raise WeatherUnavailableError(f"Weather could not be read: {e}") from e

    def build_features(self, wx: pd.DataFrame, lat, lon, origin: pd.Timestamp):
        L, H = self.cfg["lookback"], self.cfg["horizon"]
        f = pd.DataFrame(index=wx.index)
        f["G_i"] = wx["global_tilted_irradiance"].shift(-1)
        f["T2m"] = wx["temperature_2m"]
        f["WS10m"] = wx["wind_speed_10m"]
        f["cloud_cover"] = wx["cloud_cover"]
        f["rh"] = wx["relative_humidity_2m"]
        f["P"] = np.clip(self.power_reg.predict(f[self.power_features].fillna(0)), 0, None) * 1000  # W per kWp
        hour, doy = f.index.hour.to_numpy(), f.index.day_of_year.to_numpy()
        f["hour_sin"], f["hour_cos"] = np.sin(2 * np.pi * hour / 24), np.cos(2 * np.pi * hour / 24)
        f["doy_sin"], f["doy_cos"] = np.sin(2 * np.pi * doy / 365.25), np.cos(2 * np.pi * doy / 365.25)
        f["H_sun"] = pvgis_h_sun(f.index, lat, lon)
        f["ghi_f"] = wx["shortwave_radiation"].shift(-1)
        f["cc_f"] = wx["cloud_cover"]
        f["t2m_f"] = wx["temperature_2m"]

        past_idx = pd.date_range(origin - pd.Timedelta(hours=L), periods=L, freq="h")
        fut_idx = pd.date_range(origin, periods=H, freq="h")
        past = f.reindex(past_idx)[self.cfg["past_cols"]]
        fut = f.reindex(fut_idx)[self.cfg["fut_cols"]]
        if past.isna().any().any() or fut.isna().any().any():
            raise WeatherUnavailableError("Weather data does not cover the 72 h history and 24 h horizon")
        return past, fut

    @torch.no_grad()
    def predict(self, lat, lon, now: datetime | None = None, hourly: dict | None = None):
        """Forecast the next 24 h. `hourly` is an Open-Meteo hourly block fetched by the caller
        (same request as fetch_weather); without it the service fetches the weather itself."""
        dist = haversine_km(lat, lon, self.site["lat"], self.site["lon"])
        if dist > self.max_distance_km:
            raise OutsideRegionError(
                f"Location is {dist:.0f} km from {self.site['label']}; this model only covers "
                f"{self.max_distance_km} km around its training site")
        now = now or datetime.now(timezone.utc)
        origin = pd.Timestamp(now).tz_convert("UTC").tz_localize(None).floor("h")
        wx = self.weather_frame(hourly) if hourly is not None else self.fetch_weather(lat, lon)
        past, fut = self.build_features(wx, lat, lon, origin)

        scale = lambda df: torch.tensor(((df - self.mu[df.columns]) / self.sd[df.columns]).to_numpy(),
                                        dtype=torch.float32)[None]
        y = self.model(scale(past), scale(fut))[0].clamp(min=0).numpy()
        y[fut["H_sun"].to_numpy() <= 0] = 0.0  # no output while the sun is down

        c = self.cfg
        return {
            "model_version": c["model_version"],
            "architecture": c["architecture"],
            "site": c["site"],
            "distance_km": round(dist, 1),
            "issued_at": origin.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "unit": "kW per kWp",
            "hours": [{"time": t.strftime("%Y-%m-%dT%H:%M:%SZ"), "kw_per_kwp": round(float(v), 4)}
                      for t, v in zip(fut.index, y)],
            "metrics": c["metrics"],
            "inputs": {
                "weather_model": WEATHER_MODEL,
                "history_hours": c["lookback"],
                "past_output": "reconstructed from irradiance, temperature and wind",
                "array": {"tilt_deg": c["site"]["tilt"], "azimuth_deg": c["site"]["azimuth"]},
            },
        }
