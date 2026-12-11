'use client'

import { useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Form-level message: an error (role=alert) or a notice such as "check your inbox". */
export function FormMessage({ error, notice }: { error?: string[]; notice?: string }) {
  if (error?.length) {
    return (
      <div role="alert" className="flex gap-2.5 rounded-xl bg-destructive/10 px-3.5 py-3 text-[13px] text-destructive">
        <AlertCircle className="mt-px size-4 shrink-0" aria-hidden />
        <span>{error.join(' ')}</span>
      </div>
    )
  }
  if (notice) {
    return (
      <div role="status" className="flex gap-2.5 rounded-xl bg-primary/10 px-3.5 py-3 text-[13px] text-primary">
        <CheckCircle2 className="mt-px size-4 shrink-0" aria-hidden />
        <span>{notice}</span>
      </div>
    )
  }
  return null
}

type FieldProps = React.ComponentProps<typeof Input> & { id: string; label: string; error?: string[]; hint?: string }

export function Field({ id, label, error, hint, ...input }: FieldProps) {
  const describedBy = error?.length ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} aria-invalid={error?.length ? true : undefined} aria-describedby={describedBy} {...input} />
      {error?.length ? (
        <p id={`${id}-error`} className="text-[12px] text-destructive">
          {error[0]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Password input with a show/hide toggle. `autoComplete` tells password managers what to do. */
export function PasswordField({
  id = 'password',
  label = 'Password',
  autoComplete,
  error,
  hint,
  disabled,
  placeholder,
}: {
  id?: string
  label?: string
  autoComplete: 'current-password' | 'new-password'
  error?: string[]
  hint?: string
  disabled?: boolean
  placeholder?: string
}) {
  const [shown, setShown] = useState(false)
  const describedBy = error?.length ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name="password"
          type={shown ? 'text' : 'password'}
          autoComplete={autoComplete}
          required
          minLength={autoComplete === 'new-password' ? 8 : undefined}
          disabled={disabled}
          placeholder={placeholder}
          aria-invalid={error?.length ? true : undefined}
          aria-describedby={describedBy}
          className="pr-11"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground"
        >
          {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
      {error?.length ? (
        <p id={`${id}-error`} className="text-[12px] text-destructive">
          {error[0]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[12px] text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function CookieNote() {
  return (
    <p className="text-[12px] leading-relaxed text-muted-foreground">
      Signing in sets one essential cookie that keeps you signed in. There are no tracking or advertising cookies.
    </p>
  )
}
