'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const ease = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

/**
 * A large, light figure: the whole part at full ink, the decimals and unit receding. Counts up from
 * zero once on mount (skipped under reduced motion). `value` null renders an em dash (honest absence).
 */
export function Figure({
  value,
  decimals = 1,
  unit,
  prefix,
  className,
  duration = 1100,
}: {
  value: number | null | undefined
  decimals?: number
  unit?: string
  prefix?: string
  className?: string
  duration?: number
}) {
  // Starts at zero and counts up as soon as it hydrates; screen readers always get the final value.
  const [shown, setShown] = useState(0)

  useEffect(() => {
    if (value == null || !Number.isFinite(value)) return
    const span = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = span === 0 ? 1 : Math.min(1, (now - start) / span)
      setShown(value * ease(t))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])

  if (value == null || !Number.isFinite(value)) return <span className={cn('figure', className)}>—</span>
  const text = shown.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  const [whole, frac] = text.split('.')
  return (
    <span className={cn('figure whitespace-nowrap', className)}>
      <span className="sr-only">
        {prefix}
        {value.toFixed(decimals)} {unit}
      </span>
      <span aria-hidden>
        {prefix}
        {whole}
        {frac != null && <span className="opacity-55">.{frac}</span>}
        {unit && <span className="ml-[0.45em] text-[0.34em] tracking-normal opacity-70">{unit}</span>}
      </span>
    </span>
  )
}
