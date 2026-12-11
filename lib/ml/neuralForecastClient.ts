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

  const lat = coords.latitude.toFixed(3)
  const lon = coords.longitude.toFixed(3)

  let res: Response
  try {
    // The service names the exact Open-Meteo request its model needs; we make it from here and
    // post the result, because Open-Meteo rate-limits the shared IPs of the service's host.
    const hourly = await fetchServiceWeather(base, lat, lon)
    res = hourly
      ? await fetch(new URL('/forecast', base), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ lat: Number(lat), lon: Number(lon), hourly }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      : await fetch(forecastUrl(base, lat, lon), { next: { revalidate: REVALIDATE_S }, signal: AbortSignal.timeout(TIMEOUT_MS) })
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

function forecastUrl(base: string, lat: string, lon: string): URL {
  const url = new URL('/forecast', base)
  url.searchParams.set('lat', lat)
  url.searchParams.set('lon', lon)
  return url
}

/**
 * Weather for POST /forecast: ask the service which Open-Meteo request it needs (cached for a day),
 * then make it (cached like the other weather calls). Null when either step fails, so the caller
 * falls back to letting the service fetch the weather itself.
 */
async function fetchServiceWeather(base: string, lat: string, lon: string): Promise<Record<string, unknown[]> | null> {
  try {
    const specUrl = new URL('/weather-request', base)
    specUrl.searchParams.set('lat', lat)
    specUrl.searchParams.set('lon', lon)
    const specRes = await fetch(specUrl, { next: { revalidate: 24 * 60 * 60 }, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!specRes.ok) return null
    const spec = (await specRes.json()) as { url?: unknown; params?: Record<string, string | number> }
    if (typeof spec.url !== 'string' || !spec.url.startsWith('https://api.open-meteo.com/') || !spec.params) return null

    const wxUrl = new URL(spec.url)
    for (const [k, v] of Object.entries(spec.params)) wxUrl.searchParams.set(k, String(v))
    const wxRes = await fetch(wxUrl, { next: { revalidate: REVALIDATE_S }, signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!wxRes.ok) return null
    const body = (await wxRes.json()) as { hourly?: Record<string, unknown[]> }
    return body.hourly ?? null
  } catch {
    return null
  }
}
