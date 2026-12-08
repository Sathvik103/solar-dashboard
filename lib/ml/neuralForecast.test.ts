import { describe, expect, it } from 'vitest'
import {
  NeuralForecastResponseSchema,
  energyKwh,
  physicsPoints,
  scaleNeuralForecast,
  windowPoints,
  type NeuralForecastResponse,
} from './neuralForecast'

const HOUR = 3600 * 1000

function response(values: number[], start = '2026-12-08T06:00:00Z'): NeuralForecastResponse {
  const t0 = Date.parse(start)
  return {
    model_version: 'hyderabad_transformer_fcst-v1',
    architecture: 'transformer',
    site: { name: 'hyderabad', label: 'Hyderabad, Telangana', lat: 17.385, lon: 78.487 },
    distance_km: 0,
    issued_at: start,
    unit: 'kW per kWp',
    hours: values.map((v, i) => ({ time: new Date(t0 + i * HOUR).toISOString(), kw_per_kwp: v })),
    metrics: { test_mae_kw_per_kwp: 0.0205, persistence_mae_kw_per_kwp: 0.0252, skill_vs_persistence_pct: 18.8 },
    inputs: { weather_model: 'ecmwf_ifs025', history_hours: 72, array: { tilt_deg: 17, azimuth_deg: 0 } },
  }
}

describe('neural forecast response', () => {
  it('accepts a service payload and rejects a wrong unit', () => {
    expect(NeuralForecastResponseSchema.safeParse(response([0.5])).success).toBe(true)
    expect(NeuralForecastResponseSchema.safeParse({ ...response([0.5]), unit: 'kW' }).success).toBe(false)
  })

  it('rejects implausible per-kWp values', () => {
    expect(NeuralForecastResponseSchema.safeParse(response([2.5])).success).toBe(false)
  })
})

describe('scaleNeuralForecast', () => {
  it('scales per-kWp output by capacity, shading and calibration', () => {
    const [p] = scaleNeuralForecast(response([0.5]), { capacityKw: 3, shadingFactor: 0.9, calibrationFactor: 1.1 })
    expect(p.kw).toBeCloseTo(0.5 * 3 * 0.9 * 1.1, 3)
  })

  it('clips at the inverter rating and applies degradation', () => {
    const [clipped] = scaleNeuralForecast(response([0.9]), { capacityKw: 5, inverterCapacityKw: 4, calibrationFactor: 1.2 })
    expect(clipped.kw).toBe(4)
    const [aged] = scaleNeuralForecast(response([0.5]), { capacityKw: 2, systemAgeYears: 10 })
    expect(aged.kw).toBeCloseTo(0.5 * 2 * Math.pow(1 - 0.006, 10), 3)
  })

  it('places each UTC hour at its middle', () => {
    const [p] = scaleNeuralForecast(response([0.1], '2026-12-08T06:00:00Z'), { capacityKw: 1 })
    expect(new Date(p.t).toISOString()).toBe('2026-12-08T06:30:00.000Z')
  })
})

describe('time alignment', () => {
  it('treats physics stamps as IST hour ends', () => {
    // Open-Meteo's 12:00 IST value covers 11:00–12:00 IST = 05:30–06:30 UTC, middle 06:00 UTC.
    const [p] = physicsPoints([{ time: '2026-12-08T12:00', kw: 1 }])
    expect(new Date(p.t).toISOString()).toBe('2026-12-08T06:00:00.000Z')
  })

  it('keeps only points inside the window and sums energy', () => {
    const start = Date.parse('2026-12-08T06:00:00Z')
    const pts = scaleNeuralForecast(response(Array(30).fill(0.5)), { capacityKw: 2 })
    const w = windowPoints(pts, start, 24)
    expect(w).toHaveLength(24)
    expect(energyKwh(w)).toBe(24)
  })
})
