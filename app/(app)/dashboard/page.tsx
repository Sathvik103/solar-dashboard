import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { requireUser } from '@/lib/dal/users'
import { buildDashboardOverview } from '@/lib/dashboard/overview'
import { NET_METERING_SETTLEMENT_SOURCE, TARIFF_SOURCE } from '@/lib/calculations/tariffs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, Notice, Page, Stat, fmtInr, fmtNum } from '@/components/layout/Page'
import { Figure } from '@/components/layout/Figure'
import SkyPanel from '@/components/dashboard/SkyPanel'
import { DailyEnergyChart, ForecastComparisonChart, Legend, TodayOutputChart } from '@/components/charts/EnergyCharts'
import GridExchangeCard from '@/components/GridExchangeCard'
import AskButton from '@/components/assistant/AskButton'
import { weatherModelLabel } from '@/lib/ml/neuralForecast'

export const metadata = { title: 'Overview' }

const BASIS_LABEL = { installed: 'installed system', preferred: 'preferred size', recommended: 'recommended size' }
const TARIFF_LABEL = { profile: 'from your profile', 'bill-history': 'from your bills', 'slab-model': 'marginal LT-I slab' }

export default async function DashboardPage() {
  const user = await requireUser()
  const o = await buildDashboardOverview(user.id)
  const { profile, sizing, today, basis, tariffInrPerKwh: tariff, calibration, next24h } = o
  const neural = next24h?.neural.status === 'ok' ? next24h.neural.data : null
  const neuralArch = neural ? neural.architecture.charAt(0).toUpperCase() + neural.architecture.slice(1) : null

  const todayKwh = today.loggedKwh ?? today.modelledKwh
  const todayIsLogged = today.loggedKwh != null
  const place = o.location?.label ?? profile?.city ?? null

  return (
    <Page
      title="Overview"
      description={
        basis
          ? `${fmtNum(basis.capacityKw, 1)} kW ${BASIS_LABEL[basis.kind]}${place ? ` in ${place}` : ''}.`
          : 'Add your consumption to see modelled output and savings.'
      }
    >
      {!sizing && !basis && (
        <Notice>
          Nothing here is estimated until it is based on your inputs. Add your monthly units in{' '}
          <Link href="/profile" className="text-primary underline underline-offset-2">
            Settings
          </Link>{' '}
          or record bills in the{' '}
          <Link href="/history" className="text-primary underline underline-offset-2">
            Energy log
          </Link>
          .
        </Notice>
      )}
      {basis && !o.weather.available && (
        <Notice tone="warning">
          Live weather is unavailable{o.weather.error ? ` (${o.weather.error})` : ''}. Modelled values are hidden rather
          than guessed.
        </Notice>
      )}

      <SkyPanel
        location={o.location}
        output={{
          kw: o.live ? o.live.powerKw : today.currentKw,
          measured: Boolean(o.live),
          note: o.live
            ? `Measured by ${o.live.devices} device${o.live.devices > 1 ? 's' : ''}${o.live.simulated ? ' (simulated)' : ''}`
            : basis
              ? calibration
                ? 'Modelled, calibrated to your readings'
                : 'Modelled from live weather'
              : 'Needs a system size',
        }}
        today={{
          kwh: todayKwh,
          note: todayKwh == null ? 'No data yet' : todayIsLogged ? 'Logged reading' : 'Forecast for the full day',
        }}
        next24h={next24h ? { neuralKwh: next24h.neuralKwh, physicsKwh: next24h.physicsKwh } : null}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Output today</CardTitle>
              <CardDescription>Hourly estimate from irradiance and temperature at your location.</CardDescription>
            </div>
            {today.modelledKwh != null && (
              <Badge variant="outline" className="num">
                {fmtNum(today.modelledKwh, 1)} kWh
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            {today.hourly.length ? (
              <TodayOutputChart data={today.hourly} />
            ) : (
              <EmptyState title="No estimate yet">Set a system size or monthly units in Settings.</EmptyState>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <Stat
            label="Saved this month"
            value={<Figure value={o.monthToDate?.savedInr ?? null} decimals={0} prefix="₹" />}
            tone={o.monthToDate?.savedInr ? 'positive' : undefined}
            note={
              o.monthToDate
                ? `${fmtNum(o.monthToDate.loggedKwh, 1)} kWh over ${o.monthToDate.days} logged day(s)`
                : 'Log readings to track savings'
            }
          />
          <Stat
            label="Tariff per kWh"
            value={<Figure value={tariff} decimals={2} prefix="₹" />}
            note={o.tariffSource ? TARIFF_LABEL[o.tariffSource] : 'Add a bill or monthly units'}
          />
          <Stat
            label={o.grid && o.grid.netExportKwh < 0 ? 'Net draw from grid' : 'Net export to grid'}
            value={<Figure value={o.grid ? Math.abs(o.grid.netExportKwh) : null} decimals={1} unit="kWh" />}
            note={o.grid ? 'From your meter readings' : 'Log a meter reading to track this'}
          />
        </div>
      </div>

      {next24h && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Next 24 hours</CardTitle>
              <CardDescription>
                The physics model against a neural forecast trained on 19 years of hourly data for your region, both
                scaled to your system.
              </CardDescription>
            </div>
            <Legend
              items={[
                { label: 'Physics model', color: 'var(--chart-1)' },
                ...(neural ? [{ label: 'Neural forecast', color: 'var(--chart-2)', shape: 'line' as const }] : []),
              ]}
            />
          </CardHeader>
          <CardContent className="space-y-4">
            {next24h.neural.status === 'unconfigured' && (
              <Notice>The neural forecast service is not connected, so only the physics model is shown.</Notice>
            )}
            {next24h.neural.status === 'unavailable' && (
              <Notice tone="warning">
                Neural forecast unavailable ({next24h.neural.reason}). Only the physics model is shown.
              </Notice>
            )}
            <ForecastComparisonChart startMs={next24h.startMs} physics={next24h.physics} neural={next24h.neuralPoints} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Physics model', `${fmtNum(next24h.physicsKwh, 1)} kWh`],
                ['Neural forecast', next24h.neuralKwh != null ? `${fmtNum(next24h.neuralKwh, 1)} kWh` : '—'],
                ['Neural model', neural ? `${neuralArch}, ${weatherModelLabel(neural.inputs.weather_model)}` : '—'],
                [
                  'Tested on 2022–23',
                  neural
                    ? `${fmtNum(neural.metrics.skill_vs_persistence_pct, 0)}% lower error than “same as yesterday”`
                    : '—',
                ],
              ].map(([k, v]) => (
                <div key={k} className="rounded-md bg-muted px-4 py-3.5">
                  <p className="eyebrow">{k}</p>
                  <p className="num mt-1 text-[16px]">{v}</p>
                </div>
              ))}
            </div>
            {neural && (
              <p className="text-[12px] text-muted-foreground">
                The neural model reads the last {neural.inputs.history_hours} hours of weather and the{' '}
                {weatherModelLabel(neural.inputs.weather_model)} forecast for {neural.site.label}, trained for a south-facing
                array at {neural.inputs.array.tilt_deg}° tilt. Both lines use your size, shading and calibration.
                {next24h.orientationMismatch && profile?.roofOrientation
                  ? ` Your roof faces ${profile.roofOrientation}, so treat the neural line as approximate.`
                  : ''}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Last 30 days</CardTitle>
              <CardDescription>Your logged generation against the model for the same weather.</CardDescription>
            </div>
            <Legend
              items={[
                { label: 'Logged', color: 'var(--chart-2)' },
                { label: 'Modelled', color: 'var(--chart-1)', shape: 'line' },
              ]}
            />
          </CardHeader>
          <CardContent>
            {o.daily.length ? (
              <DailyEnergyChart data={o.daily} />
            ) : (
              <EmptyState title="No history yet">Log daily readings or connect a device to build this chart.</EmptyState>
            )}
          </CardContent>
        </Card>

        <GridExchangeCard grid={o.grid} billEstimate={o.billEstimate} loadCheck={o.loadCheck} />
      </div>

      {sizing && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recommendation</CardTitle>
              <CardDescription>
                Sized from {o.hasConsumptionData ? 'your billing history' : 'your profile'} at{' '}
                {fmtNum(o.stats.averageMonthlyConsumption ?? profile?.monthlyUnitsKwh ?? 0)} kWh a month.
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/analysis">
                Open planner <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ['Size', `${sizing.recommendedCapacityKw} kW`],
                ['Covers', `${sizing.coveragePercentage}% of use`],
                ['Net cost', fmtInr(sizing.netCostInr)],
                ['Subsidy', fmtInr(sizing.subsidyAmountInr)],
                ['Payback', `${sizing.paybackPeriodYears} yrs`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-md bg-muted px-4 py-3.5">
                  <p className="eyebrow">{k}</p>
                  <p className="num mt-1 text-[22px] tracking-[-0.02em]">{v}</p>
                </div>
              ))}
            </div>
            {!sizing.isRoofSufficient && (
              <p className="mt-3 text-[12px] text-warning">Roof area limits this to {sizing.maximumCapacityByRoofKw} kW.</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Model</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-[13.5px]">
            <dl className="divide-y">
              {[
                ['System', basis ? `${fmtNum(basis.capacityKw, 1)} kW, ${BASIS_LABEL[basis.kind]}` : 'Not set'],
                ['Weather', o.weather.available ? 'Open-Meteo, hourly' : 'Unavailable'],
                ['Calibration', calibration ? `×${calibration.factor} from ${calibration.days} days` : 'Needs 7 logged days'],
                [
                  'Daily error',
                  calibration
                    ? `${fmtNum(calibration.mapeBeforePercent, 1)}% → ${fmtNum(calibration.mapeAfterPercent, 1)}%`
                    : '—',
                ],
                [
                  'Neural forecast',
                  neural
                    ? `${neuralArch}, ${neural.site.label.split(',')[0]}`
                    : !next24h
                      ? basis
                        ? 'Needs live weather'
                        : 'Needs a system size'
                      : next24h.neural.status === 'unavailable'
                        ? 'Unavailable'
                        : 'Not connected',
                ],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="num text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="text-[12.5px] leading-5 text-muted-foreground">
              The physics model is fitted to your logged days over the last 90 days (least squares on daily energy) and
              re-fitted with every new reading.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rules in use</CardTitle>
            <Badge variant="outline">Sourced</Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            <p>
              <span className="text-muted-foreground">Tariff: </span>
              {TARIFF_SOURCE.schedule}. Electricity duty, FSA and ToD are billed extra.
            </p>
            <p>
              <span className="text-muted-foreground">Year-end surplus: </span>
              paid at the average pooled power purchase cost, {NET_METERING_SETTLEMENT_SOURCE}.
            </p>
            <Link href="/knowledge" className="inline-flex items-center gap-1 text-primary hover:underline">
              Search the regulations <ArrowRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Common questions</CardTitle>
          </CardHeader>
          <ul className="mx-3 mb-3 space-y-1.5">
            {[
              'How much subsidy would I get for a 3 kW system?',
              'What is the TSSPDCL approval procedure for net metering?',
              'What is the difference between net and gross metering?',
            ].map((q) => (
              <li key={q}>
                <AskButton
                  question={q}
                  variant="ghost"
                  icon={false}
                  className="h-auto w-full justify-between rounded-md bg-muted px-4 py-3 text-left font-normal whitespace-normal hover:bg-secondary"
                >
                  <span>{q}</span>
                  <ArrowRight className="text-muted-foreground" />
                </AskButton>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Page>
  )
}
