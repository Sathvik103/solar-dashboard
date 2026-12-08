import { cn } from '@/lib/utils'

/** Standard page frame: title row, optional actions, then content. */
export function Page({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('mx-auto w-full max-w-[1280px] px-4 pt-3 pb-28 sm:px-6 lg:px-8 lg:pb-12', className)}>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-[1.1] font-normal tracking-[-0.035em] text-balance sm:text-[38px]">{title}</h1>
          {description && <p className="mt-1 max-w-2xl text-[14px] leading-6 text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

/** A single headline figure. `value` is rendered in tabular mono. */
export function Stat({
  label,
  value,
  unit,
  note,
  tone,
  className,
}: {
  label: string
  value: React.ReactNode
  unit?: string
  note?: React.ReactNode
  tone?: 'positive' | 'warning' | 'primary'
  className?: string
}) {
  return (
    <div className={cn('panel flex flex-col gap-1.5 px-5 py-4', className)}>
      <span className="eyebrow">{label}</span>
      <span
        className={cn(
          'figure text-[34px]',
          tone === 'positive' && 'text-positive',
          tone === 'warning' && 'text-warning',
          tone === 'primary' && 'text-primary'
        )}
      >
        {value}
        {unit && value !== '—' && <span className="ml-1.5 text-[15px] tracking-normal text-muted-foreground">{unit}</span>}
      </span>
      {note && <span className="text-[12.5px] leading-5 text-muted-foreground">{note}</span>}
    </div>
  )
}

/** Stats separated by hairlines inside one bordered strip. */
export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-muted px-6 py-10 text-center">
      <p className="text-[14px] font-medium">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-[13px] text-muted-foreground">{children}</div>}
    </div>
  )
}

export function Notice({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'warning'
  children: React.ReactNode
}) {
  return (
    <div
      role={tone === 'warning' ? 'alert' : 'note'}
      className={cn(
        'rounded-lg px-5 py-3.5 text-[13.5px] leading-6',
        tone === 'warning' ? 'bg-accent text-accent-foreground' : 'panel text-muted-foreground'
      )}
    >
      {children}
    </div>
  )
}

export const fmtInr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
export const fmtNum = (n: number, digits = 0) =>
  n.toLocaleString('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits })
