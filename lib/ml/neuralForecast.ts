/**
 * neuralForecast.ts — parsing and scaling for the external neural forecast service.
 *
 * The service (Python, see docs/ml-integration.md §5) returns the next 24 hours of PV output
 * per kWp for a south-facing array at the latitude tilt, from a Transformer trained on 19 years
 * of hourly data for the user's region. This module validates that response and scales it to the
 * user's system the same way the physics model is scaled (capacity, shading, calibration,
 * degradation, inverter clipping). Pure: no I/O, safe to unit test.
 */
import { z } from 'zod'

export const NeuralForecastResponseSchema = z.object({
  model_version: z.string(),
  architecture: z.string(),
  site: z.object({ name: z.string(), label: z.string(), lat: z.number(), lon: z.number() }),
  distance_km: z.number(),
  issued_at: z.string(),
  unit: z.literal('kW per kWp'),
  hours: z
    .array(z.object({ time: z.string(), kw_per_kwp: z.number().min(0).max(1.5) }))
    .min(1)
    .max(48),
  metrics: z.object({
    test_mae_kw_per_kwp: z.number(),
    persistence_mae_kw_per_kwp: z.number(),
    skill_vs_persistence_pct: z.number(),
  }),
  inputs: z.object({
    weather_model: z.string(),
    history_hours: z.number(),
    array: z.object({ tilt_deg: z.number(), azimuth_deg: z.number() }),
  }),
})

export type NeuralForecastResponse = z.infer<typeof NeuralForecastResponseSchema>

export type NeuralForecastResult =
  | { status: 'ok'; data: NeuralForecastResponse }
  | { status: 'unconfigured' }
  | { status: 'unavailable'; reason: string }

export type ScaleSystem = {
  capacityKw: number
  shadingFactor?: number
  /** Per-user calibration factor fitted to logged days (1 when not calibrated). */
  calibrationFactor?: number
  inverterCapacityKw?: number
  systemAgeYears?: number
  annualDegradation?: number
}

/** One hour of output, placed at the middle of the hour (epoch ms) so series with different hour conventions line up. */
export type ForecastPoint = { t: number; kw: number }

const HOUR_MS = 3600 * 1000
const IST_OFFSET = '+05:30'

/** Neural service hours are UTC hour starts; output covers [start, start+1h). */
export function scaleNeuralForecast(res: NeuralForecastResponse, system: ScaleSystem): ForecastPoint[] {
  const degradation = Math.pow(1 - (system.annualDegradation ?? 0.006), Math.max(0, system.systemAgeYears ?? 0))
  const factor =
    system.capacityKw * (system.shadingFactor ?? 1) * (system.calibrationFactor ?? 1) * degradation
  const limit = system.inverterCapacityKw ?? system.capacityKw
  return res.hours.map((h) => ({
    t: Date.parse(h.time) + HOUR_MS / 2,
    kw: round(Math.min(Math.max(0, h.kw_per_kwp * factor), limit), 3),
  }))
}

/**
 * Physics-model samples carry Open-Meteo local timestamps (IST, no offset) where the value is the
 * mean over the preceding hour, so the hour's middle is 30 minutes before the stamp.
 */
export function physicsPoints(samples: { time: string; kw: number }[]): ForecastPoint[] {
  return samples.map((s) => ({ t: Date.parse(`${s.time}:00${IST_OFFSET}`) - HOUR_MS / 2, kw: s.kw }))
}

/** Points whose hour-middle falls inside [startMs, startMs + hours). */
export function windowPoints(points: ForecastPoint[], startMs: number, hours = 24): ForecastPoint[] {
  const end = startMs + hours * HOUR_MS
  return points.filter((p) => p.t >= startMs && p.t < end)
}

/** Readable name for an Open-Meteo model id, e.g. "ecmwf_ifs025" -> "ECMWF IFS". */
export function weatherModelLabel(id: string): string {
  if (id.startsWith('ecmwf_ifs')) return 'ECMWF IFS'
  if (id.startsWith('gfs')) return 'NOAA GFS'
  return id.replace(/_/g, ' ').toUpperCase()
}

/** Each point is one hour of mean power, so energy is the sum. */
export function energyKwh(points: ForecastPoint[]): number {
  return round(points.reduce((a, p) => a + p.kw, 0), 2)
}

function round(n: number, dp: number): number {
  const f = 10 ** dp
  return Math.round(n * f) / f
}
