'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  BadgeIndianRupee,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  History,
  Plus,
  Ruler,
  Scale,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LogoMark } from '@/components/layout/Logo'
import Markdown from './Markdown'
import ArtifactView from './ArtifactView'
import { useAssistant, type AssistantMessage } from './AssistantProvider'

const STARTERS = [
  { q: 'Which system size suits my consumption?', label: 'Size my system', icon: Ruler },
  { q: 'How much PM Surya Ghar subsidy would I get for 3 kW?', label: 'Subsidy for 3 kW', icon: BadgeIndianRupee },
  { q: 'What documents does TSSPDCL need for net metering?', label: 'Net-metering papers', icon: FileCheck2 },
  { q: 'How is surplus export settled at year end?', label: 'Year-end settlement', icon: Scale },
]

function greeting() {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }))
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const headerBtn =
  'flex size-9 items-center justify-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/26 aria-pressed:bg-white aria-pressed:text-foreground'

function Sources({ message }: { message: AssistantMessage }) {
  if (!message.citations?.length) return null
  return (
    <div className="mt-3 border-t pt-2.5">
      <p className="eyebrow mb-1.5">Sources</p>
      <ol className="space-y-1">
        {message.citations.map((c, i) => (
          <li key={c.id || i} className="flex gap-2 text-[12px] leading-5">
            <span className="num text-muted-foreground">{i + 1}.</span>
            <span className="min-w-0 flex-1">
              <span className="text-foreground">{c.title}</span>
              {c.sectionTitle && <span className="text-muted-foreground"> · {c.sectionTitle}</span>}
              {c.sourceUrl && (
                <a
                  href={c.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 inline-flex items-center gap-0.5 text-primary hover:underline"
                >
                  open <ExternalLink className="size-3" />
                </a>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Working({ message }: { message: AssistantMessage }) {
  const [open, setOpen] = useState(false)
  const tools = message.toolsUsed ?? []
  const steps = message.traceEvents ?? []
  if (tools.length === 0 && steps.length === 0) return null
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
        aria-expanded={open}
      >
        <ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
        How this was worked out
      </button>
      {open && (
        <ul className="mt-1.5 space-y-1 border-l pl-3 text-[12px] leading-5 text-muted-foreground">
          {tools.map((t, i) => (
            <li key={`t-${i}`}>
              <span className="text-foreground">{t.tool}</span>
              {t.success ? '' : ' (failed)'}
              <span className="num"> · {t.durationMs} ms</span>
            </li>
          ))}
          {steps
            .filter((s) => s.status !== 'started')
            .map((s, i) => (
              <li key={s.id || `s-${i}`} className={s.status === 'failed' ? 'text-destructive' : undefined}>
                {s.message}
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}

const SOURCE_NOTE: Record<string, string> = {
  deterministic: 'Calculated directly',
  cache: 'Same as a recent answer',
  budget: 'Daily limit reached',
  fallback: 'Figures only',
}

/** Rotating status while the assistant works, so a 2-5 s wait does not feel frozen. */
function Thinking() {
  const steps = ['Reading your profile and readings', 'Running the calculators', 'Checking the regulations', 'Writing the answer']
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 1100)
    return () => clearInterval(id)
  }, [steps.length])
  return (
    <li className="flex items-center gap-2.5 text-[13px] text-muted-foreground" aria-live="polite">
      <span className="flex gap-1">
        <span className="size-2 animate-pulse rounded-full bg-sun" />
        <span className="size-2 animate-pulse rounded-full bg-sun [animation-delay:150ms]" />
        <span className="size-2 animate-pulse rounded-full bg-sun [animation-delay:300ms]" />
      </span>
      <span key={i} className="animate-in-up">
        {steps[i]}
      </span>
    </li>
  )
}

export default function AssistantDrawer() {
  const {
    open,
    setOpen,
    send,
    messages,
    pending,
    conversations,
    conversationId,
    selectConversation,
    deleteConversation,
  } = useAssistant()
  const [draft, setDraft] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, pending])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  // Auto-grow the composer up to ~6 lines.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`
  }, [draft])

  const submit = () => {
    if (!draft.trim() || pending) return
    void send(draft)
    setDraft('')
  }

  return (
    <>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={cn(
          'fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />
      <aside
        role="dialog"
        aria-label="Assistant"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'fixed inset-2 z-50 flex flex-col overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-float)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inset-y-3 sm:right-3 sm:left-auto sm:w-[440px]',
          open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-[calc(100%+24px)] opacity-0'
        )}
      >
        <header
          className="flex shrink-0 items-center justify-between gap-3 px-4 py-3.5 text-white"
          style={{ background: 'radial-gradient(circle at 85% 0%, rgb(255 222 140 / 0.45), transparent 45%), linear-gradient(135deg, #123f63, #2a6894)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/14">
              <LogoMark tone="light" className="size-7" />
            </span>
            <div className="min-w-0">
            <p className="text-[15px] font-medium">Assistant</p>
            <p className="truncate text-[12px] text-white/75">
              {conversationId
                ? conversations.find((c) => c.id === conversationId)?.title ?? 'Conversation'
                : 'Answers cite their sources'}
            </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className={headerBtn}
              aria-label="Past conversations"
              aria-pressed={showHistory}
              onClick={() => setShowHistory((s) => !s)}
            >
              <History className="size-4" />
            </button>
            <button
              type="button"
              className={headerBtn}
              aria-label="New conversation"
              onClick={() => {
                void selectConversation(undefined)
                setShowHistory(false)
              }}
            >
              <Plus className="size-4" />
            </button>
            <button type="button" className={headerBtn} aria-label="Close assistant" onClick={() => setOpen(false)}>
              <X className="size-4" />
            </button>
          </div>
        </header>

        {showHistory ? (
          <div className="flex-1 overflow-y-auto p-2">
            {conversations.length === 0 ? (
              <p className="p-4 text-[13px] text-muted-foreground">No past conversations.</p>
            ) : (
              <ul>
                {conversations.map((c) => (
                  <li key={c.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        void selectConversation(c.id)
                        setShowHistory(false)
                      }}
                      className={cn(
                        'min-w-0 flex-1 rounded-md px-3 py-2 text-left hover:bg-muted',
                        c.id === conversationId && 'bg-muted'
                      )}
                    >
                      <span className="block truncate text-[13px]">{c.title}</span>
                      <span className="num block text-[11px] text-muted-foreground">
                        {new Date(c.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${c.title}`}
                      className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      onClick={() => void deleteConversation(c.id)}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5">
            {messages.length === 0 ? (
              <div className="flex min-h-full flex-col justify-end gap-6 pb-2">
                <div className="rise">
                  <p className="text-[30px] leading-[1.1] tracking-[-0.035em]">
                    {greeting()}.
                    <br />
                    <span className="text-muted-foreground">What would you like to know?</span>
                  </p>
                  <p className="mt-3 text-[13.5px] leading-6 text-muted-foreground">
                    Answers use your profile and readings, Telangana tariff and subsidy rules, and cite the documents they
                    rely on.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {STARTERS.map((s, i) => (
                    <button
                      key={s.q}
                      type="button"
                      onClick={() => void send(s.q)}
                      style={{ animationDelay: `${150 + i * 70}ms` }}
                      className="rise group flex flex-col items-start gap-6 rounded-2xl bg-muted p-4 text-left transition-[background-color,transform] duration-300 hover:-translate-y-0.5 hover:bg-secondary"
                    >
                      <span className="flex size-9 items-center justify-center rounded-full bg-card shadow-[var(--shadow-panel)] transition-colors group-hover:bg-sun group-hover:text-sun-foreground">
                        <s.icon className="size-4" />
                      </span>
                      <span>
                        <span className="block text-[14px] font-medium">{s.label}</span>
                        <span className="mt-0.5 block text-[12px] leading-4 text-muted-foreground">{s.q}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="space-y-5">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <li key={m.id} className="animate-in-up flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-[14px] leading-6 whitespace-pre-wrap text-background">
                        {m.content}
                      </div>
                    </li>
                  ) : (
                    <li key={m.id} className={cn('animate-in-up flex gap-3', m.failed && 'text-destructive')}>
                      <LogoMark className="mt-0.5 size-7" />
                      <div className="min-w-0 flex-1">
                      {m.failed ? <p className="text-[13px]">{m.content}</p> : <Markdown>{m.content}</Markdown>}
                      {!!m.artifacts?.length && (
                        <div className="mt-3 space-y-3">
                          {m.artifacts.map((a) => (
                            <ArtifactView key={a.id} artifact={a} />
                          ))}
                        </div>
                      )}
                      <Sources message={m} />
                      <div className="flex items-center justify-between gap-2">
                        <Working message={m} />
                        {m.source && SOURCE_NOTE[m.source] && (
                          <span className="mt-2 text-[11px] text-muted-foreground">{SOURCE_NOTE[m.source]}</span>
                        )}
                      </div>
                      {m === messages.at(-1) && !pending && !!m.suggestions?.length && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {m.suggestions.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => void send(q)}
                              className="rounded-full bg-muted px-3 py-1.5 text-left text-[12.5px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}
                      </div>
                    </li>
                  )
                )}
                {pending && <Thinking />}
              </ol>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="shrink-0 p-3 pt-1"
        >
          <div className="flex items-end gap-2 rounded-[22px] bg-muted py-2 pr-2 pl-4 ring-1 ring-transparent transition-shadow focus-within:bg-card focus-within:shadow-[var(--shadow-panel)] focus-within:ring-input">
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={2000}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder="Ask a question"
              aria-label="Message"
              className="max-h-36 min-h-6 flex-1 resize-none self-center bg-transparent py-1 text-[14px] leading-6 outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" variant="sun" size="icon-sm" disabled={pending || !draft.trim()} aria-label="Send">
              <ArrowUp />
            </Button>
          </div>
          <p className="mt-2 px-2 text-[11px] text-muted-foreground">
            Enter to send, Shift+Enter for a new line. Ctrl+J opens or closes this panel.
          </p>
        </form>
      </aside>
    </>
  )
}
