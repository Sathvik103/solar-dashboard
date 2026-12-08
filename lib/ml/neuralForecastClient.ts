import 'server-only'

import { NeuralForecastResponseSchema, type NeuralForecastResult } from './neuralForecast'

const TIMEOUT_MS = 8000
/** Inputs change at most hourly; keep the request cached for 15 minutes like the weather calls. */
const REVALIDATE_S = 15 * 60

/**
 * Next-24-hour neural forecast for a location, from the service at ML_FORECAST_URL.
 * Never throws: an unset URL, a network error, a non-2xx response (e.g. 422 outside the model's
 * region) or an unexpected payload all become a result the UI can state plainly.
 */
export async function getNeuralForecast(coords: { latitude: number; longitude: number }): Promise<NeuralForecastResult> {
  const base = process.env.ML_FORECAST_URL?.trim()
  if (!base) return { status: 'unconfigured' }

  const url = new URL('/forecast', base)
  url.searchParams.set('lat', coords.latitude.toFixed(3))
  url.searchParams.set('lon', coords.longitude.toFixed(3))

  let res: Response
  try {
    res = await fetch(url, { next: { revalidate: REVALIDATE_S }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (err) {
    return { status: 'unavailable', reason: `forecast service unreachable (${(err as Error).name})` }
  }
  if (!res.ok) {
    const detail = await res
      .json()
      .then((b: { detail?: unknown }) => (typeof b?.detail === 'string' ? b.detail : null))
      .catch(() => null)
    return { status: 'unavailable', reason: detail ?? `forecast service returned HTTP ${res.status}` }
  }

  const parsed = NeuralForecastResponseSchema.safeParse(await res.json().catch(() => null))
  if (!parsed.success) return { status: 'unavailable', reason: 'forecast service returned an unexpected response' }
  return { status: 'ok', data: parsed.data }
}
