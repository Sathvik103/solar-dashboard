/**
 * Shared pieces for every Supabase client (server components, actions and the proxy).
 *
 * Supabase sits behind Cloudflare. Some edges intermittently answer 520–527 (for example 526,
 * "invalid SSL certificate" between Cloudflare and Supabase) before the request reaches Supabase,
 * so the same request is safe to send again. Without a retry, a sign-in fails at random with an
 * empty error.
 */

const EDGE_FAILURE = new Set([520, 521, 522, 523, 524, 525, 526, 527])
const RETRIES = 2

export const supabaseFetch: typeof fetch = async (input, init) => {
  let lastError: unknown
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 250 * attempt))
    try {
      const res = await fetch(input, init)
      if (!EDGE_FAILURE.has(res.status) || attempt === RETRIES) return res
    } catch (err) {
      // Aborts are deliberate; anything else (DNS, reset connection) is worth one more try.
      if ((err as Error)?.name === 'AbortError' || attempt === RETRIES) throw err
      lastError = err
    }
  }
  throw lastError
}

/**
 * Cookie set when someone signs in without "Keep me signed in". While it is present, the
 * session cookies are written without an expiry, so the browser drops them when it closes.
 */
export const SESSION_ONLY_COOKIE = 'si-session-only'

type CookieOptions = { maxAge?: number; expires?: Date; [k: string]: unknown }

export function sessionCookieOptions<T extends CookieOptions>(options: T, sessionOnly: boolean): T {
  if (!sessionOnly) return options
  // Removing a cookie uses maxAge 0; keep that so sign-out still clears it.
  if (options.maxAge === 0) return options
  const rest = { ...options }
  delete rest.maxAge
  delete rest.expires
  return rest
}
