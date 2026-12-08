/**
 * Sunrise and sunset from the NOAA general solar position equations (accurate to about a minute
 * at Indian latitudes), and where the sun is along today's arc. Pure; no I/O.
 */

const RAD = Math.PI / 180

export type SunDay = {
  sunriseMs: number
  sunsetMs: number
  /** 0 at sunrise, 1 at sunset; null when the sun is down. */
  progress: number | null
  phase: 'night' | 'dawn' | 'day' | 'dusk'
}

function dayOfYearUtc(d: Date): number {
  const start = Date.UTC(d.getUTCFullYear(), 0, 1)
  return Math.floor((d.getTime() - start) / 86_400_000) + 1
}

/** Sunrise/sunset (UTC epoch ms) for the UTC calendar day containing `date`. */
export function sunTimes(date: Date, lat: number, lon: number): { sunriseMs: number; sunsetMs: number } {
  const n = dayOfYearUtc(date)
  const g = ((2 * Math.PI) / 365) * (n - 1)
  const eqtime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const cosHa = Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) - Math.tan(lat * RAD) * Math.tan(decl)
  const ha = Math.acos(Math.min(1, Math.max(-1, cosHa))) / RAD
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  return {
    sunriseMs: midnight + (720 - 4 * (lon + ha) - eqtime) * 60_000,
    sunsetMs: midnight + (720 - 4 * (lon - ha) - eqtime) * 60_000,
  }
}

const TWILIGHT_MS = 50 * 60_000

/** Today's sun at a location: times, arc progress and the sky phase used to colour the sky panel. */
export function sunDay(now: Date, lat: number, lon: number): SunDay {
  // Use the local solar day: shift by longitude so evening in India still maps to the same day.
  const localNoonish = new Date(now.getTime() + (lon / 15) * 3_600_000)
  const { sunriseMs, sunsetMs } = sunTimes(localNoonish, lat, lon)
  const t = now.getTime()
  const progress = t >= sunriseMs && t <= sunsetMs ? (t - sunriseMs) / (sunsetMs - sunriseMs) : null
  let phase: SunDay['phase'] = 'night'
  if (Math.abs(t - sunriseMs) <= TWILIGHT_MS) phase = 'dawn'
  else if (Math.abs(t - sunsetMs) <= TWILIGHT_MS) phase = 'dusk'
  else if (progress != null) phase = 'day'
  return { sunriseMs, sunsetMs, progress, phase }
}

/** "6:38 am" in IST. */
export function istClock(ms: number): string {
  return new Date(ms)
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
    .replace(/\s?(AM|PM|am|pm)$/, (m) => ` ${m.trim().toLowerCase()}`)
}
