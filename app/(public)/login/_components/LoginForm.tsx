'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { CookieNote, Field, FormMessage, PasswordField } from '@/components/auth/AuthFields'
import { logInAction, type AuthActionState } from '@/actions/auth'

export default function LoginForm() {
  const [state, formAction, isPending] = useActionState(logInAction, undefined as AuthActionState | undefined)
  const searchParams = useSearchParams()
  const redirect = searchParams?.get('redirect') || '/dashboard'
  const remember = state?.values?.remember ?? true

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="redirect" value={redirect} />
      <FormMessage error={state?.errors?.general} notice={state?.notice} />

      <Field
        id="email"
        name="email"
        type="email"
        label="Email address"
        autoComplete="username"
        inputMode="email"
        placeholder="name@example.com"
        defaultValue={state?.values?.email}
        required
        disabled={isPending}
        error={state?.errors?.email}
      />

      <PasswordField autoComplete="current-password" disabled={isPending} error={state?.errors?.password} />

      <label className="flex cursor-pointer items-center gap-2.5 text-[13px]">
        <input
          type="checkbox"
          name="remember"
          defaultChecked={remember}
          key={String(remember)}
          className="size-4 rounded accent-[var(--primary)]"
        />
        Keep me signed in on this device
      </label>

      <Button type="submit" className="mt-1 w-full" disabled={isPending}>
        {isPending ? 'Signing in…' : 'Sign in'}
      </Button>

      <p className="text-center text-[13px] text-muted-foreground">
        New here?{' '}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
      <CookieNote />
    </form>
  )
}
