import Link from 'next/link'
import { Sunrise, Sunset } from 'lucide-react'
import { Figure } from '@/components/layout/Figure'
import AskButton from '@/components/assistant/AskButton'
import { istClock, sunDay, type SunDay } from '@/lib/solar/sunPath'
import type { Coordinates } from '@/lib/data/weather'
import { cn } from '@/lib/utils'

/** Telangana is the product's home; with no saved location the sky is drawn for Hyderabad but no times are shown. */
const FALLBACK = { latitude: 17.385, longitude: 78.4867 }

export const SKY: Record<SunDay['phase'], { sky: [string, string, string]; hills: [string, string, string]; glow: string }> = {
  night: { sky: ['#08131f', '#0f2a40', '#1b4352'], hills: ['#173b33', '#102c26', '#0a1e19'], glow: 'rgb(140 180 230 / 0.18)' },
  dawn: { sky: ['#223a63', '#a36a63', '#f2b36b'], hills: ['#4d6448', '#34523b', '#1f3b2b'], glow: 'rgb(255 196 110 / 0.6)' },
  day: { sky: ['#123f63', '#2a6894', '#78abc8'], hills: ['#43815a', '#2c6545', '#174830'], glow: 'rgb(255 222 140 / 0.55)' },
  dusk: { sky: ['#252a58', '#93495f', '#f0975a'], hills: ['#4a5b44', '#33503a', '#1e3829'], glow: 'rgb(255 170 100 / 0.6)' },
}

const ARC = { cx: 300, cy: 292, rows: [212, 228, 244, 260], dots: 46 }

export function SunArc({ progress }: { progress: number | null }) {
  const dots: React.ReactNode[] = []
  ARC.rows.forEach((r, ri) => {
    const n = Math.round(ARC.dots * (r / ARC.rows[ARC.rows.length - 1]))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const a = Math.PI * (1 - f)
      const lit = progress != null && f <= progress
      dots.push(
        <circle
          key={`${ri}-${i}`}
          cx={ARC.cx + r * Math.cos(a)}
          cy={ARC.cy - r * Math.sin(a)}
          r={lit ? 3.1 : 2.4}
          fill="#fff"
          opacity={lit ? 0.95 - ri * 0.08 : 0.22}
          className={lit ? 'dot-on' : undefined}
          style={lit ? { animationDelay: `${200 + f * 1500}ms` } : undefined}
        />
      )
    }
  })
  const sunA = progress != null ? Math.PI * (1 - progress) : null
  const sr = 278
  return (
    <svg viewBox="0 0 600 300" className="w-full" aria-hidden>
      {dots}
      {sunA != null && progress != null && (
        <g
          className="sun-sweep"
          style={{ transformOrigin: `${ARC.cx}px ${ARC.cy}px`, ['--sweep' as string]: `${progress * 180}deg` }}
        >
          <g transform={`translate(${ARC.cx + sr * Math.cos(sunA)} ${ARC.cy - sr * Math.sin(sunA)})`}>
            <circle r={26} fill="#f4c23d" className="glow-pulse" />
            <circle r={15} fill="#f4c23d" opacity={0.35} />
            <circle r={9} fill="#ffe08a" />
          </g>
        </g>
      )}
    </svg>
  )
}

export function Hills({ colors, className = 'h-[36%]' }: { colors: [string, string, string]; className?: string }) {
  return (
    <svg viewBox="0 0 1200 240" preserveAspectRatio="none" className={cn('absolute inset-x-0 bottom-0 w-full', className)} aria-hidden>
      <path d="M0 150 C150 100 300 125 450 98 S750 62 900 104 S1100 132 1200 92 V240 H0Z" fill={colors[0]} opacity={0.85} />
      <path d="M0 186 C200 142 380 172 560 142 S880 120 1040 162 S1150 172 1200 150 V240 H0Z" fill={colors[1]} />
      {/* A row of rooftop modules catching the light on the near ridge. */}
      <g opacity={0.9}>
        {Array.from({ length: 7 }, (_, i) => {
          const x = 500 + i * 34
          const y = 160 + i * 0.8
          return (
            <g key={i}>
              <path d={`M${x} ${y} l26 -10 l6 12 l-26 10 Z`} fill="#16324d" />
              <path d={`M${x + 2} ${y - 1} l24 -9`} stroke="#9cc3e6" strokeOpacity={0.55} strokeWidth={1} />
            </g>
          )
        })}
      </g>
      <path d="M0 214 C180 190 420 206 640 186 S980 202 1200 180 V240 H0Z" fill={colors[2]} />
    </svg>
  )
}

export default function SkyPanel({
  location,
  output,
  today,
  next24h,
  sunAt,
  actions = true,
  className,
}: {
  /** Fixed sun for illustrations (landing page); live sun otherwise. */
  sunAt?: Pick<SunDay, 'progress' | 'phase'>
  actions?: boolean
  className?: string
  location: Coordinates | null
  output: { kw: number | null; note: string; measured: boolean }
  today: { kwh: number | null; note: string }
  next24h: { neuralKwh: number | null; physicsKwh: number } | null
}) {
  const where = location ?? FALLBACK
  const live = sunDay(new Date(), where.latitude, where.longitude)
  const sun = sunAt ? { ...live, ...sunAt } : live
  const theme = SKY[sun.phase]
  const sunX = sun.progress != null ? 8 + sun.progress * 84 : 50
  const sunY = sun.progress != null ? 62 - Math.sin(Math.PI * sun.progress) * 44 : 100
  const pill = 'inline-flex h-7 items-center whitespace-nowrap gap-1.5 rounded-full bg-white/14 px-3 text-[12.5px] text-white backdrop-blur-md'

  return (
    <section
      aria-label="Your system right now"
      className={cn('relative isolate overflow-hidden rounded-3xl text-white shadow-[var(--shadow-float)]', className)}
      style={{
        background: `radial-gradient(circle at ${sunX}% ${sunY}%, ${theme.glow}, transparent 42%), linear-gradient(180deg, ${theme.sky[0]} 0%, ${theme.sky[1]} 58%, ${theme.sky[2]} 100%)`,
      }}
    >
      <Hills colors={theme.hills} className="h-[30%]" />
      <div className="relative grid grid-cols-2 gap-x-4 gap-y-6 px-5 pt-5 pb-5 sm:px-8 sm:pt-6 lg:grid-cols-[1fr_minmax(0,560px)_1fr] lg:gap-y-0">
        <div className="order-2 lg:order-1">
          <p className="text-[13.5px] text-white/80">Today</p>
          <Figure value={today.kwh} unit="kWh" className="mt-2 block text-[44px] sm:text-[56px]" />
          <p className={cn(pill, 'mt-3')}>{today.note}</p>
        </div>

        <div className="relative order-1 col-span-2 mx-auto w-full max-w-[560px] pb-16 sm:pb-6 lg:order-2 lg:col-span-1 lg:pb-0">
          <SunArc progress={sun.progress} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center">
            <p className="text-[13.5px] text-white/80">Output now</p>
            <Figure value={output.kw} decimals={2} unit="kW" className="mt-1 text-[72px] sm:text-[104px]" />
            <p className={cn(pill, 'mt-3')}>
              <span className={cn('size-1.5 rounded-full', output.measured ? 'bg-[#7be0a6]' : 'bg-sun')} />
              {output.note}
            </p>
          </div>
        </div>

        <div className="order-3 text-right">
          <p className="text-[13.5px] text-white/80">Next 24 hours</p>
          <Figure
            value={next24h?.neuralKwh ?? next24h?.physicsKwh ?? null}
            unit="kWh"
            className="mt-2 block text-[44px] sm:text-[56px]"
          />
          <p className={cn(pill, 'mt-3')}>
            {next24h == null
              ? 'Needs a system size'
              : next24h.neuralKwh != null
                ? `Neural · physics ${next24h.physicsKwh.toFixed(1)}`
                : 'Physics model'}
          </p>
        </div>

        <div className="order-4 col-span-2 mt-14 flex flex-wrap items-end justify-between gap-3 sm:mt-16 lg:col-span-3 lg:-mt-2">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            {location && <span className={pill}>{location.label.split(',')[0]}</span>}
            {location && !sunAt && (
              <>
                <span className={pill}>
                  <Sunrise className="size-3.5" /> {istClock(sun.sunriseMs)}
                </span>
                <span className={pill}>
                  <Sunset className="size-3.5" /> {istClock(sun.sunsetMs)}
                </span>
              </>
            )}
          </div>
          {actions && (
          <div className="flex items-center gap-2">
            <Link
              href="/history"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/14 px-4 text-[13.5px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/24"
            >
              Log a reading
            </Link>
            <AskButton
              question="Summarise my solar performance and savings this month."
              className="h-10 bg-white px-4 text-foreground hover:bg-white/90"
            >
              Ask about this
            </AskButton>
          </div>
          )}
        </div>
      </div>
    </section>
  )
}
