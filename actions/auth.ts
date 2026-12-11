'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { cookies, headers } from 'next/headers'
import type { AuthError } from '@supabase/supabase-js'
import { createSupabaseServerClient } from '@/lib/db/client'
import { SESSION_ONLY_COOKIE } from '@/lib/db/supabaseFetch'
import { clientIp, enforce } from '@/lib/rate-limit'

async function authThrottled(): Promise<AuthActionState | null> {
  const r = await enforce('auth', clientIp(await headers()))
  return r.allowed
    ? null
    : { errors: { general: [`Too many attempts. Try again in ${Math.ceil(r.retryAfterSeconds / 60)} minute(s).`] } }
}

export type AuthActionState = {
  errors?: {
    fullName?: string[]
    email?: string[]
    password?: string[]
    general?: string[]
  }
  /** Shown instead of an error, e.g. "check your inbox". */
  notice?: string
  /** What was typed, so a failed attempt does not clear the form. Never includes the password. */
  values?: { fullName?: string; email?: string; remember?: boolean }
  success?: boolean
}

const SignUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name (at least 2 characters)'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters'),
})

const LogInSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Enter your email address').email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
})

const UNAVAILABLE = 'The sign-in service is not responding right now. Please try again in a minute.'

/** Plain-language message for a Supabase auth error. Unknown errors never claim a cause. */
function authMessage(error: AuthError, flow: 'signin' | 'signup'): string {
  const status = error.status ?? 0
  if (status >= 500 || status === 0) return UNAVAILABLE
  switch (error.code) {
    case 'invalid_credentials':
      return 'That email and password do not match an account.'
    case 'email_not_confirmed':
      return 'Confirm your email first: open the link we sent you, then sign in.'
    case 'user_already_exists':
    case 'email_exists':
      return 'An account with this email already exists. Sign in instead.'
    case 'weak_password':
      return 'Choose a stronger password: at least 8 characters, not a common one.'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'signup_disabled':
      return 'New sign-ups are turned off at the moment.'
    case 'email_address_invalid':
      return 'That email address cannot be used. Check it, or try another.'
  }
  return flow === 'signin' ? 'Sign-in failed. Check your details and try again.' : 'Could not create the account. Please try again.'
}

/** Only same-site paths, so a crafted link cannot send someone elsewhere after signing in. */
function safeRedirect(raw: FormDataEntryValue | null): string {
  const path = typeof raw === 'string' ? raw : ''
  return path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\') ? path : '/dashboard'
}

async function rememberChoice(remember: boolean) {
  const store = await cookies()
  if (remember) store.delete(SESSION_ONLY_COOKIE)
  else store.set(SESSION_ONLY_COOKIE, '1', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' })
}

export async function signUpAction(_prev: AuthActionState | undefined, formData: FormData): Promise<AuthActionState> {
  const values = {
    fullName: String(formData.get('full_name') ?? ''),
    email: String(formData.get('email') ?? ''),
  }
  const throttled = await authThrottled()
  if (throttled) return { ...throttled, values }

  const parsed = SignUpSchema.safeParse({ ...values, password: formData.get('password') ?? '' })
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors, values }
  const { fullName, email, password } = parsed.data

  let hasSession = false
  try {
    const supabase = await createSupabaseServerClient({ sessionOnly: false })
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } })
    if (error) return { errors: { general: [authMessage(error, 'signup')] }, values }
    // With email confirmation on, Supabase returns a user with no identities for an existing address
    // (so it does not reveal who has an account) and no session for a new one.
    if (data.user && data.user.identities?.length === 0) {
      return { errors: { general: ['An account with this email already exists. Sign in instead.'] }, values }
    }
    hasSession = !!data.session
  } catch {
    return { errors: { general: [UNAVAILABLE] }, values }
  }

  if (!hasSession) {
    return { notice: `Check ${email} for a confirmation link, then sign in.`, values, success: true }
  }
  await rememberChoice(true)
  redirect('/dashboard')
}

export async function logInAction(_prev: AuthActionState | undefined, formData: FormData): Promise<AuthActionState> {
  const remember = formData.get('remember') === 'on'
  const values = { email: String(formData.get('email') ?? ''), remember }
  const throttled = await authThrottled()
  if (throttled) return { ...throttled, values }

  const parsed = LogInSchema.safeParse({ email: values.email, password: formData.get('password') ?? '' })
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors, values }
  const { email, password } = parsed.data

  try {
    const supabase = await createSupabaseServerClient({ sessionOnly: !remember })
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { errors: { general: [authMessage(error, 'signin')] }, values }
    if (!data.session) return { errors: { general: [UNAVAILABLE] }, values }
  } catch {
    return { errors: { general: [UNAVAILABLE] }, values }
  }

  await rememberChoice(remember)
  redirect(safeRedirect(formData.get('redirect')))
}

export async function logOutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient()
    await supabase.auth.signOut()
  } catch {
    // Sign-out still clears the local session below.
  }
  ;(await cookies()).delete(SESSION_ONLY_COOKIE)
  redirect('/')
}
