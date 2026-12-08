import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import Image from 'next/image'
import HeroWidget from '@/components/marketing/HeroWidget'
import Reveal from '@/components/motion/Reveal'
import { Figure } from '@/components/layout/Figure'
import { PHOTOS } from '@/lib/photos'
import SkyPanel from '@/components/dashboard/SkyPanel'
import PipelineDiagram from '@/components/devices/PipelineDiagram'
import { NET_METERING_SETTLEMENT_INR_PER_KWH, TARIFF_SOURCE } from '@/lib/calculations/tariffs'
import { PM_SURYA_GHAR } from '@/lib/calculations/financial'
import { SITE, jsonLd } from '@/lib/site'

export const metadata = {
  title: { absolute: `${SITE.name} · ${SITE.tagline}` },
  description: SITE.description,
  alternates: { canonical: '/' },
}

const STEPS = [
  {
    title: 'Plan',
    body: 'Enter one bill and your roof. Generation is modelled from ten years of measured weather for your city; savings follow the real slab ladder month by month.',
  },
  {
    title: 'Connect',
    body: 'Register your inverter or meter. A small agent reads it over Modbus, or your MQTT broker forwards readings, every few minutes.',
  },
  {
    title: 'Track',
    body: 'Readings roll up into daily energy, the model calibrates itself to your roof, and the dashboard shows what you saved against what the weather allowed.',
  },
]

const FACT_FIGURES = [
  { k: 'PM Surya Ghar subsidy cap, reached at 3 kW', value: PM_SURYA_GHAR.capInr, decimals: 0, prefix: '₹', unit: undefined },
  { k: 'Top LT-I slab, per unit above 800 units', value: 10, decimals: 2, prefix: '₹', unit: undefined },
  { k: 'Year-end payout per unused surplus kWh', value: NET_METERING_SETTLEMENT_INR_PER_KWH, decimals: 2, prefix: '₹', unit: undefined },
]

const FAQS = [
  {
    q: 'Do I need hardware to use SolarIntel?',
    a: 'No. Planning works from one electricity bill. Connecting an inverter or meter adds live monitoring and lets the model calibrate to your roof.',
  },
  {
    q: 'Which inverters work?',
    a: 'Any inverter that exposes SunSpec registers over Modbus TCP, anything already publishing to MQTT, or any device that can make an HTTPS request.',
  },
  {
    q: 'Does the assistant make things up?',
    a: 'It only answers about rooftop solar, tariffs, subsidies and your own data, uses the calculators for every number, cites the documents it relies on, and flags any amount it cannot trace.',
  },
]

export default function HomePage() {
  const structured = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: SITE.name,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Web',
        description: SITE.description,
        url: SITE.url,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        areaServed: { '@type': 'State', name: 'Telangana' },
      },
      { '@type': 'Organization', name: SITE.name, url: SITE.url, logo: `${SITE.url}/icon.svg` },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />

      <section className="mx-auto w-full max-w-[1280px] px-4 pt-2 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[36px] text-white shadow-[var(--shadow-float)]">
          <Image
            src={PHOTOS.arrayAtSunrise.src}
            alt={PHOTOS.arrayAtSunrise.alt}
            fill
            priority
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="ken-burns -z-10 object-cover object-[50%_70%]"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(6_14_24/0.72)_0%,rgb(6_14_24/0.35)_45%,transparent_70%),linear-gradient(180deg,rgb(6_14_24/0.35)_0%,transparent_35%,rgb(6_14_24/0.45)_100%)]"
          />
          <div className="relative grid min-h-[620px] gap-10 px-6 pt-14 pb-10 sm:px-12 sm:pt-20 lg:min-h-[min(780px,calc(100svh-110px))] lg:grid-cols-[1fr_auto] lg:pb-44">
            <div>
              <h1 className="max-w-[820px] text-[46px] leading-[0.98] font-normal tracking-[-0.04em] text-balance sm:text-[68px] lg:text-[84px]">
                <span className="rise block">Know what your roof</span>
                <span className="rise block [animation-delay:120ms]">will earn</span>
                <span className="rise block text-white/65 [animation-delay:240ms]">before you install.</span>
              </h1>
              <p className="rise mt-6 max-w-[500px] text-[16.5px] leading-7 text-white/85 [animation-delay:380ms]">
                Size a system from your bill and roof, price it with the subsidy, then connect your inverter and see what it
                actually produces against what the weather allowed.
              </p>
              <div className="rise mt-9 flex flex-wrap items-center gap-3 [animation-delay:500ms]">
                <Link
                  href="/signup"
                  className="group inline-flex h-12 items-center gap-3 rounded-full bg-white pr-1.5 pl-6 text-[15px] font-medium text-foreground transition-colors hover:bg-white/90"
                >
                  Create a free account
                  <span className="flex size-9 items-center justify-center rounded-full bg-foreground text-white transition-transform duration-300 group-hover:rotate-45">
                    <ArrowUpRight className="size-4" />
                  </span>
                </Link>
                <Link
                  href="/guides"
                  className="inline-flex h-12 items-center rounded-full border border-white/25 bg-white/12 px-6 text-[15px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/22"
                >
                  Read the guides
                </Link>
              </div>
            </div>
            <div className="rise self-end [animation-delay:700ms] lg:mb-4">
              <HeroWidget />
            </div>
          </div>

          <dl className="notch relative grid grid-cols-1 gap-6 bg-background px-6 pt-8 pb-2 text-foreground sm:grid-cols-3 lg:absolute lg:bottom-0 lg:left-0 lg:w-[820px] lg:rounded-tr-[36px] lg:pr-10 lg:pb-0 lg:pl-12">
            {FACT_FIGURES.map((f) => (
              <div key={f.k}>
                <dd>
                  <Figure value={f.value} decimals={f.decimals} prefix={f.prefix} unit={f.unit} className="text-[44px]" />
                </dd>
                <dt className="mt-2 text-[13.5px] leading-5 text-muted-foreground">{f.k}</dt>
              </div>
            ))}
          </dl>
          <a
            href={PHOTOS.arrayAtSunrise.href}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute right-5 bottom-4 hidden text-[11px] text-white/70 hover:text-white lg:block"
          >
            Photo: {PHOTOS.arrayAtSunrise.credit} / Unsplash
          </a>
        </div>
        <p className="mt-4 text-[12.5px] text-muted-foreground">{TARIFF_SOURCE.schedule}.</p>
      </section>

      <section className="mx-auto w-full max-w-[1280px] px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <Reveal className="grid gap-10 lg:grid-cols-[0.8fr_1.6fr] lg:items-end">
          <h2 className="text-[38px] leading-[1.05] font-normal tracking-[-0.035em] text-balance sm:text-[52px]">
            Your roof, hour by hour.
          </h2>
          <p className="max-w-xl text-[15.5px] leading-7 text-muted-foreground lg:justify-self-end">
            The overview follows the sun over your own roof: what it is producing now, what today will total, and what a
            neural forecast trained on 19 years of local weather expects tomorrow. Modelled values are always labelled as
            modelled.{' '}
            <Link href="/guides/rooftop-solar-generation-hyderabad" className="font-medium text-primary underline-offset-4 hover:underline">
              How generation is modelled
            </Link>
          </p>
        </Reveal>
        <div className="mt-10 grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          <Reveal as="figure" delay={100}>
            <SkyPanel
              location={null}
              sunAt={{ progress: 0.34, phase: 'day' }}
              actions={false}
              output={{ kw: 1.86, measured: false, note: 'Modelled from live weather' }}
              today={{ kwh: 14.6, note: 'Forecast for the full day' }}
              next24h={{ neuralKwh: 14.1, physicsKwh: 14.6 }}
            />
            <figcaption className="mt-3 text-[12.5px] text-muted-foreground">
              Illustration: a 3 kW roof in Hyderabad on a clear December morning.
            </figcaption>
          </Reveal>
          <Reveal as="figure" delay={220} className="relative min-h-[360px] overflow-hidden rounded-3xl shadow-[var(--shadow-float)]">
            <Image
              src={PHOTOS.indianRooftops.src}
              alt={PHOTOS.indianRooftops.alt}
              fill
              sizes="(min-width: 1024px) 440px, 100vw"
              className="object-cover transition-transform duration-[1.6s] ease-out hover:scale-105"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <figcaption className="absolute inset-x-5 bottom-5 text-white">
              <p className="text-[22px] leading-tight tracking-[-0.02em]">Built for Indian rooftops</p>
              <p className="mt-1.5 text-[13.5px] leading-5 text-white/80">
                Flat RCC roofs, shade from water tanks, LT-I slabs and TGSPDCL net metering are in the model, not footnotes.
              </p>
              <a href={PHOTOS.indianRooftops.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[11px] text-white/60 hover:text-white">
                Photo: {PHOTOS.indianRooftops.credit} / Unsplash
              </a>
            </figcaption>
          </Reveal>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto w-full max-w-[1280px] scroll-mt-24 px-4 sm:px-6 lg:px-8">
        <Reveal className="panel px-6 py-12 sm:px-12 lg:py-16">
          <h2 className="max-w-2xl text-[34px] leading-[1.08] font-normal tracking-[-0.035em] text-balance sm:text-[44px]">
            From one bill to a calibrated, monitored system.
          </h2>
          <ol className="stagger mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl bg-muted p-6">
                <span className="flex size-9 items-center justify-center rounded-full bg-foreground text-[13px] text-background">
                  {i + 1}
                </span>
                <h3 className="mt-8 text-[22px] font-normal tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[14.5px] leading-6 text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6">
            <PipelineDiagram className="rounded-xl bg-muted" />
          </div>
        </Reveal>
      </section>

      <section className="mx-auto grid w-full max-w-[1280px] gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.6fr] lg:px-8 lg:py-28">
        <h2 className="text-[34px] leading-[1.08] font-normal tracking-[-0.035em] sm:text-[44px]">Before you sign up</h2>
        <Reveal className="space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group panel px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px]">
                {f.q}
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted transition-transform duration-300 group-open:rotate-45">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="mt-3 max-w-[62ch] text-[14.5px] leading-7 text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <section className="mx-auto w-full max-w-[1280px] px-4 pb-6 sm:px-6 lg:px-8">
        <Reveal className="relative isolate overflow-hidden rounded-3xl bg-sun px-8 py-12 text-sun-foreground sm:px-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-[34px] leading-[1.05] font-normal tracking-[-0.035em] sm:text-[44px]">
                Start with one electricity bill.
              </h2>
              <p className="mt-3 text-[15px] opacity-80">Units, bill amount and roof area are enough for a first proposal.</p>
            </div>
            <Link
              href="/signup"
              className="inline-flex h-12 items-center gap-3 rounded-full bg-foreground pr-1.5 pl-6 text-[15px] font-medium text-background transition-colors hover:bg-foreground/85"
            >
              Get started
              <span className="flex size-9 items-center justify-center rounded-full bg-white text-foreground">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  )
}
