'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { CookieNote, Field, FormMessage, PasswordField } from '@/components/auth/AuthFields'
import { signUpAction, type AuthActionState } from '@/actions/auth'

export default function SignupForm() {
  const [state, formAction, isPending] = useActionState(signUpAction, undefined as AuthActionState | undefined)
  const done = state?.success && state.notice

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormMessage error={state?.errors?.general} notice={state?.notice} />

      {!done && (
        <>
          <Field
            id="full_name"
            name="full_name"
            type="text"
            label="Full name"
            autoComplete="name"
            placeholder="Your name"
            defaultValue={state?.values?.fullName}
            required
            disabled={isPending}
            error={state?.errors?.fullName}
          />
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
          <PasswordField
            autoComplete="new-password"
            disabled={isPending}
            error={state?.errors?.password}
            hint="At least 8 characters."
          />

          <Button type="submit" className="mt-1 w-full" disabled={isPending}>
            {isPending ? 'Creating account…' : 'Create account'}
          </Button>
        </>
      )}

      <p className="text-center text-[13px] text-muted-foreground">
        {done ? 'Confirmed your email?' : 'Already have an account?'}{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
      <CookieNote />
    </form>
  )
}
