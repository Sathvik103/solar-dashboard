import { afterEach, describe, expect, it, vi } from 'vitest'
import { sessionCookieOptions, supabaseFetch } from './supabaseFetch'

afterEach(() => vi.unstubAllGlobals())

const reply = (status: number) => new Response('{}', { status })

describe('supabaseFetch', () => {
  it('retries Cloudflare edge failures and returns the first good response', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(reply(526)).mockResolvedValueOnce(reply(200))
    vi.stubGlobal('fetch', fetchMock)
    const res = await supabaseFetch('https://x.supabase.co/auth/v1/token', { method: 'POST' })
    expect(res.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not retry ordinary errors such as wrong credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(400))
    vi.stubGlobal('fetch', fetchMock)
    expect((await supabaseFetch('https://x.supabase.co/auth/v1/token')).status).toBe(400)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('gives up after two retries and returns the last edge failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(526))
    vi.stubGlobal('fetch', fetchMock)
    expect((await supabaseFetch('https://x.supabase.co/auth/v1/health')).status).toBe(526)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})

describe('sessionCookieOptions', () => {
  it('drops the expiry for session-only sign-ins but keeps deletions', () => {
    expect(sessionCookieOptions({ maxAge: 400, path: '/' }, true)).toEqual({ path: '/' })
    expect(sessionCookieOptions({ maxAge: 0, path: '/' }, true)).toEqual({ maxAge: 0, path: '/' })
    expect(sessionCookieOptions({ maxAge: 400 }, false)).toEqual({ maxAge: 400 })
  })
})
