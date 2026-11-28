import { Link, useRouterState } from '@tanstack/react-router'
import {
  Activity,
  BarChart3,
  Bell,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Search,
  Settings,
  Shield,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Input } from '@nasiko/ui/primitives/input'
import type { DataProvenance, SwitchVerdict } from './types'
import { VoiceVisionAssistant } from './VoiceVisionAssistant'

const TABS = [
  { to: '/switchsafe', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/switchsafe/discovery', label: 'AI Discovery', icon: Compass, exact: false },
  { to: '/switchsafe/compare', label: 'Comparison & Evaluation', icon: BarChart3, exact: false },
  { to: '/switchsafe/intelligence', label: 'Intelligence & Reports', icon: Activity, exact: false },
  { to: '/switchsafe/settings', label: 'Workspace & Settings', icon: Settings, exact: false },
] as const

export function SwitchSafeShell({
  title,
  subtitle,
  provenance = 'sample',
  searchQuery,
  onSearchChange,
  actions,
  children,
}: {
  title: string
  subtitle: string
  provenance?: DataProvenance
  searchQuery?: string
  onSearchChange?: (v: string) => void
  actions?: ReactNode
  children: ReactNode
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const [notifOpen, setNotifOpen] = useState(false)

  return (
    <div className="relative min-h-screen bg-[#08080b] text-zinc-100 antialiased selection:bg-red-600/30">
      {/* Subtle burgundy/blood-red ambient glow matching SwitchSafe AI design */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 -right-32 h-96 w-96 rounded-full bg-red-900/20 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-rose-950/25 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-950/40 bg-[#111116]/90 px-4 py-2.5 shadow-lg shadow-black/40 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-600 to-rose-900 shadow-sm shadow-red-900/50">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tracking-tight text-white">
                SwitchSafe <span className="text-red-500">AI</span>
              </span>
              <span className="hidden text-xs text-zinc-500 sm:inline">
                Powered by Nasiko Replay Evals
              </span>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-3">
            {onSearchChange !== undefined ? (
              <div className="relative hidden w-64 md:block">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <Input
                  type="search"
                  value={searchQuery ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search models, agents, tasks..."
                  aria-label="Search models, agents, or tasks"
                  className="h-8 w-full rounded-lg border-white/10 bg-black/40 pr-3 pl-8 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-red-500/50"
                />
              </div>
            ) : null}

            <ProvenanceBadge provenance={provenance} />

            <Link
              to="/evals"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-white"
            >
              <FlaskConical className="h-3.5 w-3.5 text-red-400" />
              <span className="hidden sm:inline">Nasiko Evals</span>
            </Link>

            <Link
              to="/switchsafe/auth"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:text-white"
            >
              <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Account</span>
            </Link>

            <div className="relative">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((o) => !o)}
                className="relative h-8 w-8 rounded-lg border border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
              </Button>
              {notifOpen ? (
                <div
                  role="region"
                  aria-label="SwitchSafe notifications"
                  className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-white/10 bg-[#14141b] p-3 text-xs shadow-xl shadow-black/60"
                >
                  <div className="mb-2 flex items-center justify-between font-semibold text-white">
                    <span>Notifications</span>
                    <span className="text-[11px] font-normal text-zinc-400">{provenance}</span>
                  </div>
                  <ul className="space-y-2 text-zinc-300">
                    <li className="rounded-lg border border-white/5 bg-black/30 p-2">
                      Budget Guardian active — monitor spend in Workspace &amp; Settings.
                    </li>
                    <li className="rounded-lg border border-white/5 bg-black/30 p-2">
                      Run paired Nasiko evals to unlock Measured switch-safety verdicts.
                    </li>
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* 5-Page Navigation Bar */}
        <nav
          aria-label="SwitchSafe AI sections"
          className="mb-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#101015]/85 p-1.5 backdrop-blur-md"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to)
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'bg-gradient-to-r from-red-600 to-rose-700 text-white shadow-sm shadow-red-950/50'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Page Header */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">{title}</h1>
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>

        {/* Page Content */}
        <main>{children}</main>
      </div>
      <VoiceVisionAssistant />
    </div>
  )
}

export function Panel({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={cn(
        'rounded-xl border border-white/10 bg-gradient-to-b from-[#14141b]/95 to-[#0e0e13]/95 p-4 shadow-lg shadow-black/30',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function KpiCard({
  label,
  value,
  delta,
  deltaTone = 'positive',
  icon,
}: {
  label: string
  value: string
  delta?: string
  deltaTone?: 'positive' | 'warning' | 'neutral'
  icon: ReactNode
}) {
  return (
    <Panel className="flex flex-col justify-between gap-2 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">{label}</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-500/20 bg-red-950/40 text-red-400">
          {icon}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xl font-semibold tracking-tight text-white tabular-nums">
          {value}
        </span>
        {delta ? (
          <span
            className={cn(
              'text-xs font-medium tabular-nums',
              deltaTone === 'positive' && 'text-emerald-400',
              deltaTone === 'warning' && 'text-amber-400',
              deltaTone === 'neutral' && 'text-zinc-400',
            )}
          >
            {delta}
          </span>
        ) : null}
      </div>
    </Panel>
  )
}

export function ProvenanceBadge({ provenance }: { provenance: DataProvenance }) {
  const styles: Record<DataProvenance, string> = {
    measured: 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300',
    estimated: 'border-amber-500/30 bg-amber-950/40 text-amber-300',
    sample: 'border-red-500/30 bg-red-950/40 text-red-300',
    catalog: 'border-sky-500/30 bg-sky-950/40 text-sky-300',
  }
  const labels: Record<DataProvenance, string> = {
    measured: 'Measured (Nasiko)',
    estimated: 'Estimated',
    sample: 'Illustrative Sample',
    catalog: 'Verified Catalog',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium',
        styles[provenance],
      )}
    >
      <Sparkles className="h-2.5 w-2.5" />
      {labels[provenance]}
    </span>
  )
}

export function VerdictBadge({ verdict }: { verdict: SwitchVerdict }) {
  const map: Record<SwitchVerdict, { label: string; cls: string }> = {
    SAFE_TO_SWITCH: {
      label: 'SAFE TO SWITCH',
      cls: 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300',
    },
    REVIEW_REQUIRED: {
      label: 'REVIEW REQUIRED',
      cls: 'border-amber-500/40 bg-amber-950/60 text-amber-300',
    },
    INSUFFICIENT_EVIDENCE: {
      label: 'INSUFFICIENT EVIDENCE',
      cls: 'border-zinc-500/40 bg-zinc-900/80 text-zinc-300',
    },
    DO_NOT_SWITCH: {
      label: 'DO NOT SWITCH',
      cls: 'border-red-500/40 bg-red-950/70 text-red-300',
    },
  }
  const item = map[verdict]
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-wide',
        item.cls,
      )}
    >
      {item.label}
    </span>
  )
}
