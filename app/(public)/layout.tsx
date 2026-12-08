import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'

/**
 * Static marketing layout: no session lookup here, so the landing page and guides can be prerendered
 * and cached. Signed-in visitors to /login or /signup are redirected to the dashboard by those pages.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto grid h-[68px] w-full max-w-[1280px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:px-8">
          <Link href="/" aria-label="SolarIntel home" className="justify-self-start">
            <Logo />
          </Link>
          <nav
            className="hidden items-center rounded-full bg-card p-1 text-[14px] shadow-[var(--shadow-panel)] md:flex"
            aria-label="Site"
          >
            {[
              ['/guides', 'Guides'],
              ['/guides/pm-surya-ghar-subsidy', 'Subsidy'],
              ['/guides/telangana-electricity-tariff', 'Tariff'],
              ['/#how-it-works', 'How it works'],
            ].map(([href, label]) => (
              <Link key={href} href={href} className="rounded-full px-4 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                {label}
              </Link>
            ))}
          </nav>
          <nav className="flex items-center gap-2 justify-self-end" aria-label="Account">
            <Link href="/login" className="hidden rounded-full px-4 py-2 text-[14px] text-muted-foreground hover:text-foreground sm:block">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground pr-1 pl-4 text-[14px] font-medium text-background transition-colors hover:bg-foreground/85"
            >
              Create account
              <span className="flex size-8 items-center justify-center rounded-full bg-sun text-sun-foreground">
                <ArrowUpRight className="size-4" />
              </span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mx-auto w-full max-w-[1280px] px-4 pb-6 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-3xl bg-foreground px-8 py-10 text-[13.5px] text-white/65 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-3 max-w-xs leading-6">Rooftop solar planning and monitoring for Telangana homes.</p>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-white">Guides</p>
            <Link href="/guides/telangana-electricity-tariff" className="block hover:text-white">Telangana tariff</Link>
            <Link href="/guides/pm-surya-ghar-subsidy" className="block hover:text-white">PM Surya Ghar subsidy</Link>
            <Link href="/guides/rooftop-solar-generation-hyderabad" className="block hover:text-white">Generation in Hyderabad</Link>
          </div>
          <div className="space-y-2">
            <p className="font-medium text-white">Data</p>
            <p>Tariffs: TGSPDCL FY 2025-26 schedule, retained FY 2026-27.</p>
            <p>Weather: Open-Meteo. Subsidy: MNRE PM Surya Ghar.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
