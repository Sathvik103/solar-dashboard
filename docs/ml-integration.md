# SolarIntel — Python ML Integration Contract

## 1. System Integration Architecture

```
┌────────────────────────────────────────────────────────┐
│                   SolarIntel Platform                  │
│       (Next.js 16 + Supabase PostgreSQL Storage)       │
└───────────────────────────┬────────────────────────────┘
                            │
              1. GET /api/ml/dataset
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│             External Python ML Subsystem               │
│   (Jupyter / Scikit-learn / XGBoost / PyTorch Engine)  │
│                                                        │
│   - Ingests Historical JSON Tabular Records            │
│   - Trains Solar Generation & Consumption Regressors   │
│   - Computes Performance Metrics (MAE, RMSE, R²)       │
└───────────────────────────┬────────────────────────────┘
                            │
       2. Writes Inferences to public.ml_predictions
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│            SolarIntel Analytics Visualization          │
│   (Predicted vs Actual Charts, Model Status Badges)    │
└────────────────────────────────────────────────────────┘
```

---

## 2. Training Dataset Export Contract (`GET /api/ml/dataset`)

### Endpoint Details:
- **HTTP Method:** `GET`
- **Path:** `/api/ml/dataset?type=consumption_forecast`
- **Authentication:** Supabase Session Cookie (Authenticated User)

### JSON Response Schema:
```json
{
  "user_id": "8f3e2b1a-9c4d-4e5f-b6a7-8c9d0e1f2a3b",
  "dataset_type": "consumption_forecast",
  "exported_at": "2025-01-15T10:30:00.000Z",
  "total_records": 24,
  "feature_names": [
    "date",
    "month",
    "year",
    "consumption_kwh",
    "bill_amount_inr",
    "tariff_rate_inr",
    "peak_demand_kw",
    "solar_irradiance_ghi",
    "ambient_temperature_c",
    "generation_kwh",
    "source"
  ],
  "records": [
    {
      "date": "2024-01-01",
      "month": "Jan",
      "year": 2024,
      "consumption_kwh": 310,
      "bill_amount_inr": 2350,
      "tariff_rate_inr": 7.6,
      "peak_demand_kw": 3.2,
      "solar_irradiance_ghi": 5.1,
      "ambient_temperature_c": 23,
      "generation_kwh": 0,
      "source": "user_entered"
    }
  ]
}
```

---

## 3. Prediction Ingestion Contract (`public.ml_predictions`)

The Python ML pipeline writes predictions into `public.ml_predictions` using either direct Supabase client (`supabase-py`) or database SQL insert.

### Table Schema:
| Column | Type | Description |
| :--- | :--- | :--- |
| `user_id` | UUID | Authenticated user ID |
| `prediction_type` | TEXT | `'consumption_forecast'` \| `'solar_generation_forecast'` \| `'electricity_bill_forecast'` |
| `prediction_date` | DATE | Future date for forecast (e.g. `'2025-06-01'`) |
| `predicted_value` | NUMERIC | Model forecast output |
| `actual_value` | NUMERIC | Actual observed value (null for future months) |
| `unit` | TEXT | Units of measurement (e.g. `'kWh'`, `'INR'`) |
| `model_version` | TEXT | Identifier (e.g. `'SolarForecast-XGBoost-v1'`) |
| `confidence` | NUMERIC | Confidence score between `0.0` and `1.0` |
| `metadata` | JSONB | Hyperparameters, upper/lower prediction bounds |

---

## 4. UI Rendering Behavior (stored predictions)
1. **Awaiting Model (Default):** If `ml_predictions` is empty, SolarIntel displays a status banner (no placeholder forecasts or metrics are shown):
   > *"Analytics predictions will appear here once the SolarIntel Python model is connected."*
2. **Active Predictions:** When records are present, SolarIntel renders:
   - **Predicted vs Actual** comparative line charts and variance tables.
   - **Model Telemetry Card:** Active model version, last trained date, record count, and metrics.

---

## 5. Live Neural Forecast Service (`ML_FORECAST_URL`)

Separate from the stored predictions above: an HTTP service that returns the **next 24 hours** of PV output,
computed on request from live weather. The Overview's **Next 24 hours** card plots it against the physics model.

### Model
- Encoder-only Transformer over the past 72 h and the next 24 h as one token sequence; each future token predicts its hour.
- Trained on PVGIS-ERA5 hourly output for a 1 kWp south-facing array at 17° tilt in Hyderabad, 2005–2019
  (validation 2020–21, test 2022–23), with ERA5 weather and simulated day-ahead forecasts built from real ECMWF IFS
  forecast errors measured over 2024–25.
- Test 2022–23: MAE 0.0205 kW/kWp vs 0.0252 for "same as yesterday" (−19%); RMSE −24%.
- Past hourly output is reconstructed from irradiance, temperature and wind (R² 0.9999 on the test years), because
  household telemetry is daily totals.
- Covers locations within 350 km of Hyderabad (most of Telangana); other locations get HTTP 422.

### Contract
- `GET {ML_FORECAST_URL}/forecast?lat=17.385&lon=78.487`
- `200` body (validated with zod in `lib/ml/neuralForecast.ts`):

```json
{
  "model_version": "hyderabad_transformer_fcst-v1",
  "architecture": "transformer",
  "site": { "name": "hyderabad", "label": "Hyderabad, Telangana", "lat": 17.385, "lon": 78.487, "tilt": 17, "azimuth": 0 },
  "distance_km": 0.0,
  "issued_at": "2026-12-08T06:00:00Z",
  "unit": "kW per kWp",
  "hours": [{ "time": "2026-12-08T06:00:00Z", "kw_per_kwp": 0.6752 }],
  "metrics": { "test_mae_kw_per_kwp": 0.0205, "test_rmse_kw_per_kwp": 0.0464, "persistence_mae_kw_per_kwp": 0.0252, "skill_vs_persistence_pct": 18.8 },
  "inputs": { "weather_model": "ecmwf_ifs025", "history_hours": 72, "past_output": "reconstructed from irradiance, temperature and wind", "array": { "tilt_deg": 17, "azimuth_deg": 0 } }
}
```

- `hours[].time` is the **UTC start** of each hour. The dashboard places it at the hour's middle; physics-model
  samples (Open-Meteo, IST, value = mean over the preceding hour) are placed at their middle too, so the two lines
  are aligned in time.
- `422` outside the model's region, `503` when Open-Meteo is unreachable; `detail` explains why and is shown in the card.
- `GET {ML_FORECAST_URL}/health` returns the model version and metrics.

### Scaling to the user's system (`scaleNeuralForecast`)
`kW = kw_per_kwp × capacity × shading × calibration factor × degradation`, clipped at the inverter rating, using the
same inputs as the physics model. The calibration factor is fitted against the physics model, so it is an
approximation for the neural line. Non-south roofs get a note that the neural line is approximate.

### Running it
The service lives in the separate forecasting project (`src/serve.py`):

```powershell
uvicorn serve:app --app-dir src --host 127.0.0.1 --port 8000
```

Then set `ML_FORECAST_URL=http://127.0.0.1:8000` in `.env.local`. Requests are cached for 15 minutes by Next and
per hour by the service.
