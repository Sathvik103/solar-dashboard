import { cn } from '@/lib/utils'

/**
 * SolarIntel mark: an S drawn as the sun's path — one arc for the morning, one for the afternoon —
 * with the sun itself at the leading end. Works at 16 px and in one colour.
 */
export function LogoMark({ className, tone = 'ink' }: { className?: string; tone?: 'ink' | 'light' }) {
  const stroke = tone === 'light' ? '#fcfcfa' : '#121713'
  return (
    <svg viewBox="0 0 32 32" className={cn('size-8 shrink-0', className)} aria-hidden>
      <path
        d="M21.2 9.4A6.1 6.1 0 1 0 16 16a6.1 6.1 0 1 1-5.2 6.6"
        fill="none"
        stroke={stroke}
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <circle cx="24.4" cy="6.6" r="3.1" fill="#f4c23d" />
    </svg>
  )
}

export function Logo({ className, tone = 'ink' }: { className?: string; tone?: 'ink' | 'light' }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <LogoMark tone={tone} />
      <span className={cn('text-[18px] font-medium tracking-[-0.03em]', tone === 'light' && 'text-white')}>
        solar<span className="opacity-55">intel</span>
      </span>
    </span>
  )
}
