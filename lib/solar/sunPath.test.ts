import { describe, expect, it } from 'vitest'
import { istClock, sunDay, sunTimes } from './sunPath'

const HYD = { lat: 17.385, lon: 78.4867 }

describe('sunTimes', () => {
  it('matches published Hyderabad sunrise and sunset in December within 5 minutes', () => {
    // 8 Dec 2026: sunrise about 6:37 am, sunset about 5:41 pm IST.
    const { sunriseMs, sunsetMs } = sunTimes(new Date('2026-12-08T06:00:00Z'), HYD.lat, HYD.lon)
    const rise = Date.parse('2026-12-08T06:37:00+05:30')
    const set = Date.parse('2026-12-08T17:41:00+05:30')
    expect(Math.abs(sunriseMs - rise)).toBeLessThan(5 * 60_000)
    expect(Math.abs(sunsetMs - set)).toBeLessThan(5 * 60_000)
  })
})

describe('sunDay', () => {
  it('is mid-arc around solar noon', () => {
    const d = sunDay(new Date('2026-12-08T12:09:00+05:30'), HYD.lat, HYD.lon)
    expect(d.phase).toBe('day')
    expect(d.progress).toBeGreaterThan(0.45)
    expect(d.progress).toBeLessThan(0.55)
  })
  it('reports night with no progress at 10 pm', () => {
    const d = sunDay(new Date('2026-12-08T22:00:00+05:30'), HYD.lat, HYD.lon)
    expect(d.phase).toBe('night')
    expect(d.progress).toBeNull()
  })
  it('reports dusk near sunset', () => {
    expect(sunDay(new Date('2026-12-08T17:45:00+05:30'), HYD.lat, HYD.lon).phase).toBe('dusk')
  })
})

describe('istClock', () => {
  it('formats in IST', () => {
    expect(istClock(Date.parse('2026-12-08T01:07:00Z'))).toBe('6:37 am')
  })
})
