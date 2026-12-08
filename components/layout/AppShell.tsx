'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpenText,
  ChevronDown,
  Cpu,
  Ellipsis,
  LayoutGrid,
  LineChart,
  LogOut,
  MessageSquareText,
  ReceiptText,
  Ruler,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { logOutAction } from '@/actions/auth'
import AssistantProvider, { useAssistant } from '@/components/assistant/AssistantProvider'
import AssistantDrawer from '@/components/assistant/AssistantDrawer'
import CommandPalette from './CommandPalette'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'

const NAV = [
  { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/devices', label: 'Devices', icon: Cpu },
  { href: '/history', label: 'Energy log', icon: LineChart },
  { href: '/billing', label: 'Bills', icon: ReceiptText },
  { href: '/analysis', label: 'Planner', icon: Ruler },
  { href: '/knowledge', label: 'Regulations', icon: BookOpenText },
]
const SETTINGS = { href: '/profile', label: 'Settings', icon: Settings }
/** The phone tab bar keeps the four daily destinations; the rest sit behind "More". */
const TAB_BAR = ['/dashboard', '/history', '/billing', '/analysis']

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

/** Pill navigation: a dark capsule slides to the active page. */
function PillNav() {
  const pathname = usePathname()
  const refs = useRef<Record<string, HTMLAnchorElement | null>>({})
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const active = NAV.find((n) => isActive(pathname, n.href))
    const el = active ? refs.current[active.href] : null
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
  }, [pathname])

  return (
    <nav
      className="relative hidden items-center rounded-full bg-card p-1 shadow-[var(--shadow-panel)] lg:flex"
      aria-label="Main"
    >
      {pill && (
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-full bg-foreground shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)] transition-[left,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {NAV.map((n) => {
        const active = isActive(pathname, n.href)
        return (
          <Link
            key={n.href}
            href={n.href}
            ref={(el) => {
              refs.current[n.href] = el
            }}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative z-10 rounded-full px-4 py-2 text-[14px] transition-colors duration-300',
              active ? 'text-background' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {n.label}
          </Link>
        )
      })}
    </nav>
  )
}

function AccountMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account"
        className="flex h-10 items-center gap-1 rounded-full bg-card py-1 pr-2 pl-1 shadow-[var(--shadow-panel)] transition-colors hover:bg-muted"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-sun text-[13px] font-medium text-sun-foreground uppercase">
          {email.slice(0, 1)}
        </span>
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </button>
      {open && (
        <div
          role="menu"
          className="animate-in-up absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-lg bg-popover p-1.5 shadow-[var(--shadow-float)]"
        >
          <p className="truncate px-3 py-2 text-[12.5px] text-muted-foreground">{email}</p>
          <Link
            role="menuitem"
            href="/profile"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[14px] hover:bg-muted"
          >
            <Settings className="size-4 text-muted-foreground" /> Settings
          </Link>
          <form action={logOutAction}>
            <button
              role="menuitem"
              type="submit"
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-[14px] hover:bg-muted"
            >
              <LogOut className="size-4 text-muted-foreground" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

function HeaderActions({ onSearch }: { onSearch: () => void }) {
  const { toggle, open } = useAssistant()
  return (
    <>
      <button
        type="button"
        onClick={onSearch}
        className="hidden h-10 items-center gap-2 rounded-full bg-card pr-2 pl-3.5 text-[13.5px] text-muted-foreground shadow-[var(--shadow-panel)] transition-colors hover:text-foreground xl:flex"
      >
        <Search className="size-4" />
        Search or ask
        <kbd className="ml-3 rounded-full bg-muted px-2 py-0.5 font-sans text-[11px]">Ctrl K</kbd>
      </button>
      <button
        type="button"
        onClick={onSearch}
        aria-label="Search"
        className="flex size-10 items-center justify-center rounded-full bg-card shadow-[var(--shadow-panel)] hover:bg-muted xl:hidden"
      >
        <Search className="size-4" />
      </button>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label="Assistant"
        className={cn(
          'flex size-10 items-center justify-center rounded-full shadow-[var(--shadow-panel)] transition-colors',
          open ? 'bg-foreground text-background' : 'bg-card hover:bg-muted'
        )}
      >
        <MessageSquareText className="size-4" />
      </button>
    </>
  )
}

/** Phone and tablet: a floating dark tab bar; the active tab is a sun disc. */
function TabBar({ onMore, moreOpen }: { onMore: () => void; moreOpen: boolean }) {
  const pathname = usePathname()
  const tabs = NAV.filter((n) => TAB_BAR.includes(n.href))
  const inMore = !tabs.some((t) => isActive(pathname, t.href))
  const item = (active: boolean) =>
    cn(
      'flex size-12 items-center justify-center rounded-full transition-colors duration-300',
      active ? 'bg-sun text-sun-foreground' : 'text-white/70 hover:text-white'
    )
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:hidden"
    >
      <div className="flex items-center gap-1 rounded-full bg-foreground p-1.5 shadow-[var(--shadow-float)]">
        {tabs.map((t) => {
          const active = isActive(pathname, t.href)
          return (
            <Link key={t.href} href={t.href} aria-label={t.label} aria-current={active ? 'page' : undefined} className={item(active)}>
              <t.icon className="size-5" />
            </Link>
          )
        })}
        <button type="button" aria-label="More pages" aria-expanded={moreOpen} onClick={onMore} className={item(inMore || moreOpen)}>
          <Ellipsis className="size-5" />
        </button>
      </div>
    </nav>
  )
}

function MoreSheet({ onClose }: { onClose: () => void }) {
  const pathname = usePathname()
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-foreground/30 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div className="animate-in-up absolute inset-x-3 bottom-3 rounded-2xl bg-popover p-3 shadow-[var(--shadow-float)]">
        <div className="mb-1 flex items-center justify-between px-2 py-1">
          <Logo />
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <nav className="grid grid-cols-2 gap-2" aria-label="All pages">
          {[...NAV, SETTINGS].map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 rounded-lg px-4 py-3.5 text-[14.5px]',
                isActive(pathname, n.href) ? 'bg-foreground text-background' : 'bg-muted'
              )}
            >
              <n.icon className="size-4.5" />
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}

function Shell({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname()
  const [more, setMore] = useState(false)
  const [palette, setPalette] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close the menu after navigation
    setMore(false)
  }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((p) => !p)
      }
    }
    const onScroll = () => setScrolled(window.scrollY > 4)
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div className="min-h-screen">
      <header
        className={cn(
          'sticky top-0 z-40 transition-[background-color,backdrop-filter] duration-300',
          scrolled ? 'bg-background/80 backdrop-blur-xl' : 'bg-transparent'
        )}
      >
        <div className="mx-auto grid h-[68px] w-full max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" aria-label="SolarIntel overview" className="justify-self-start">
            <Logo />
          </Link>
          <PillNav />
          <div className="col-start-3 flex items-center gap-2 justify-self-end">
            <HeaderActions onSearch={() => setPalette(true)} />
            <AccountMenu email={email} />
          </div>
        </div>
      </header>

      <main className="min-w-0">{children}</main>
      <TabBar onMore={() => setMore((m) => !m)} moreOpen={more} />
      {more && <MoreSheet onClose={() => setMore(false)} />}
      {palette && <CommandPalette open onOpenChange={setPalette} />}
      <AssistantDrawer />
    </div>
  )
}

export default function AppShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <AssistantProvider>
      <Shell email={email}>{children}</Shell>
    </AssistantProvider>
  )
}
