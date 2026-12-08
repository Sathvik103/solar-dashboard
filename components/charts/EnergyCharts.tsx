'use client'

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
  type TooltipValueType,
} from 'recharts'

const AXIS = { fontSize: 11, fill: 'var(--muted-foreground)', fontFamily: 'var(--font-geist)' }

function ChartTooltip({ active, payload, label, unit }: Partial<TooltipContentProps<TooltipValueType, string | number>> & { unit: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md bg-foreground px-3.5 py-2.5 text-[12px] text-background shadow-[var(--shadow-float)]">
      <p className="mb-1 font-medium">{label}</p>
      {payload
        .filter((p) => p.value != null)
        .map((p) => (
          <p key={String(p.dataKey)} className="flex items-center gap-2 text-background/70">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            {p.name}
            <span className="num ml-auto pl-3 text-background">
              {Number(p.value).toFixed(2)} {unit}
            </span>
          </p>
        ))}
    </div>
  )
}

export function TodayOutputChart({ data, height = 240 }: { data: { hour: string; output: number }[]; height?: number }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 6" />
          <XAxis dataKey="hour" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={56} unit=" kW" />
          <Tooltip cursor={{ stroke: 'var(--border)' }} content={(p) => <ChartTooltip {...p} unit="kW" />} />
          <Area
            type="monotone"
            dataKey="output"
            name="Estimated output"
            stroke="var(--chart-1)"
            strokeWidth={1.75}
            fill="var(--chart-1)"
            fillOpacity={0.12}
            animationDuration={700}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

const HOUR_MS = 3600 * 1000
const IST_MS = 5.5 * HOUR_MS

/** "3pm" / "3:30pm" in IST, computed by hand so server and client render identical text. */
function istTimeLabel(t: number): string {
  const minutes = Math.round(((((t + IST_MS) / 60000) % 1440) + 1440) % 1440)
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  const suffix = h >= 12 ? 'pm' : 'am'
  return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${suffix}`
}

/** Physics model vs neural forecast for the next 24 hours, on a shared time axis (IST labels). */
export function ForecastComparisonChart({
  startMs,
  physics,
  neural,
  height = 240,
}: {
  startMs: number
  physics: { t: number; kw: number }[]
  neural: { t: number; kw: number }[]
  height?: number
}) {
  const rows = [
    ...physics.map((p) => ({ t: p.t, physics: p.kw, neural: null as number | null })),
    ...neural.map((p) => ({ t: p.t, physics: null as number | null, neural: p.kw })),
  ].sort((a, b) => a.t - b.t)
  const end = startMs + 24 * HOUR_MS
  // Ticks every 3 hours on whole IST hours.
  const firstIstHour = Math.ceil((startMs + IST_MS) / HOUR_MS) * HOUR_MS - IST_MS
  const ticks: number[] = []
  for (let t = firstIstHour; t <= end; t += HOUR_MS) {
    if (Math.round((t + IST_MS) / HOUR_MS) % 3 === 0) ticks.push(t)
  }
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 6" />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[startMs, end]}
            ticks={ticks}
            tickFormatter={istTimeLabel}
            tick={AXIS}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={AXIS}
            tickLine={false}
            axisLine={false}
            width={56}
            tickCount={5}
            tickFormatter={(v: number) => `${v.toFixed(1)} kW`}
          />
          <Tooltip
            cursor={{ stroke: 'var(--border)' }}
            content={(p) => <ChartTooltip {...p} label={p.label != null ? istTimeLabel(Number(p.label)) : ''} unit="kW" />}
          />
          <Area
            type="monotone"
            dataKey="physics"
            name="Physics model"
            stroke="var(--chart-1)"
            strokeWidth={1.5}
            fill="var(--chart-1)"
            fillOpacity={0.1}
            connectNulls
            animationDuration={700}
          />
          <Line
            type="monotone"
            dataKey="neural"
            name="Neural forecast"
            stroke="var(--chart-2)"
            strokeWidth={2}
            dot={false}
            connectNulls
            animationDuration={700}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function DailyEnergyChart({
  data,
  height = 240,
}: {
  data: { date: string; loggedKwh: number | null; modelledKwh: number | null }[]
  height?: number
}) {
  const rows = data.map((d) => ({ ...d, label: d.date.slice(5).replace('-', '/') }))
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 6" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={64} unit=" kWh" />
          <Tooltip cursor={{ fill: 'var(--muted)' }} content={(p) => <ChartTooltip {...p} unit="kWh" />} />
          <Bar dataKey="loggedKwh" name="Logged" fill="var(--chart-2)" radius={[6, 6, 6, 6]} maxBarSize={14} animationDuration={700} />
          <Line
            type="monotone"
            dataKey="modelledKwh"
            name="Modelled"
            stroke="var(--chart-1)"
            strokeWidth={1.75}
            dot={false}
            connectNulls
            animationDuration={700}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Simple vertical bars for a short daily series; null values render as gaps. */
export function DailyBars({
  data,
  unit,
  height = 200,
}: {
  data: { date: string; value: number | null }[]
  unit: string
  height?: number
}) {
  const rows = data.map((d) => ({ ...d, label: d.date.slice(5).replace('-', '/') }))
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 6" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={64} unit={` ${unit}`} />
          <Tooltip cursor={{ fill: 'var(--muted)' }} content={(p) => <ChartTooltip {...p} unit={unit} />} />
          <Bar dataKey="value" name="Energy" fill="var(--chart-1)" radius={[6, 6, 6, 6]} maxBarSize={36} animationDuration={600} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function Legend({ items }: { items: { label: string; color: string; shape?: 'bar' | 'line' }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-foreground">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <span
            className={i.shape === 'line' ? 'h-0.5 w-3' : 'size-2.5 rounded-[2px]'}
            style={{ background: i.color }}
          />
          {i.label}
        </span>
      ))}
    </div>
  )
}
