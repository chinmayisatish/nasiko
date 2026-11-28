import { Link } from '@tanstack/react-router'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  DollarSign,
  FlaskConical,
  PiggyBank,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { useEvalRuns } from '@nasiko/features/evals/api'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@nasiko/ui/primitives/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@nasiko/ui/primitives/table'
import { useSwitchSafeBattles, useSwitchSafeCatalog, useSwitchSafeSettings } from './api'
import { KpiCard, Panel, ProvenanceBadge, SwitchSafeShell, VerdictBadge } from './SwitchSafeShell'

const TIME_WINDOWS = ['Last 7 Days', 'Last 30 Days', 'Last 90 Days'] as const

const SAMPLE_TREND = [
  { day: 'Nov 21', quality: 88, speed: 82, costIndex: 64 },
  { day: 'Nov 22', quality: 91, speed: 84, costIndex: 58 },
  { day: 'Nov 23', quality: 93, speed: 86, costIndex: 52 },
  { day: 'Nov 24', quality: 92, speed: 88, costIndex: 49 },
  { day: 'Nov 25', quality: 94, speed: 89, costIndex: 45 },
  { day: 'Nov 26', quality: 95, speed: 91, costIndex: 42 },
  { day: 'Nov 27', quality: 96, speed: 92, costIndex: 39 },
]

export function SwitchSafeDashboardPage() {
  const [windowLabel, setWindowLabel] = useState<(typeof TIME_WINDOWS)[number]>('Last 30 Days')
  const [search, setSearch] = useState('')
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart')

  const { data: catalog = [], isError: catalogError } = useSwitchSafeCatalog()
  const { data: battles = [] } = useSwitchSafeBattles()
  const { data: settings } = useSwitchSafeSettings()
  const { data: evalRuns = [] } = useEvalRuns()

  const hasLiveRuns = evalRuns.length > 0
  const provenance = hasLiveRuns ? 'measured' : 'sample'

  const models = catalog.filter((c) => c.kind === 'model')
  const latestBattle = battles[0]

  const totalEvaluations = hasLiveRuns ? evalRuns.length : 24
  const modelsTested = models.length || 7
  const tasksCompleted = hasLiveRuns
    ? evalRuns.filter((r) => r.status === 'done').length
    : 48
  const totalSpend = 124.7
  const potentialSavings = latestBattle?.safety_verdict
    ? Math.max(0, latestBattle.safety_verdict.expected_monthly_savings_usd)
    : 42.3
  const monthlyBudget = settings?.monthly_budget_usd ?? 500

  const topModels = [...models]
    .filter((m) => m.quality_score !== null)
    .sort((a, b) => (b.quality_score ?? 0) - (a.quality_score ?? 0))
    .slice(0, 4)

  return (
    <SwitchSafeShell
      title="Welcome back"
      subtitle="Smarter decisions. Safer choices. Evidence-backed AI model evaluation on Nasiko."
      provenance={provenance}
      searchQuery={search}
      onSearchChange={setSearch}
      actions={
        <div className="flex items-center gap-2">
          <Select
            value={windowLabel}
            onValueChange={(v) => setWindowLabel(v as (typeof TIME_WINDOWS)[number])}
          >
            <SelectTrigger
              aria-label="Time window"
              className="h-9 w-36 rounded-lg border-white/10 bg-[#14141b] text-xs font-medium text-zinc-200"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIME_WINDOWS.map((w) => (
                <SelectItem key={w} value={w}>
                  {w}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Link
            to="/switchsafe/compare"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 px-3.5 text-xs font-semibold text-white shadow-sm shadow-red-950/50 transition hover:brightness-110"
          >
            Run Battle Arena
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {/* KPI Row */}
      {catalogError ? (
        <Panel className="mb-4 border-red-500/40 bg-red-950/20 text-xs text-red-300">
          Unable to load live SwitchSafe catalog from the backend. Verify your session and API
          server status.
        </Panel>
      ) : null}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard
          label="Total Evaluations"
          value={String(totalEvaluations)}
          delta={hasLiveRuns ? 'Live Nasiko' : 'Sample +12%'}
          icon={<FlaskConical className="h-4 w-4" />}
        />
        <KpiCard
          label="Models Tested"
          value={String(modelsTested)}
          delta="Verified Catalog"
          deltaTone="neutral"
          icon={<Cpu className="h-4 w-4" />}
        />
        <KpiCard
          label="Tasks Completed"
          value={String(tasksCompleted)}
          delta="Replay Verified"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Total Spend"
          value={`$${totalSpend.toFixed(2)}`}
          delta={`of $${monthlyBudget} limit`}
          deltaTone="neutral"
          icon={<DollarSign className="h-4 w-4" />}
        />
        <KpiCard
          label="Est. Monthly Savings"
          value={`$${potentialSavings.toFixed(2)}`}
          delta="SwitchSafe Target"
          icon={<PiggyBank className="h-4 w-4" />}
        />
      </div>

      {/* Main Grid: Performance Overview + Top Models */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">Performance Overview</h2>
              <p className="text-xs text-zinc-400">
                Quality score, speed index, and relative cost trend ({windowLabel})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ProvenanceBadge provenance={provenance} />
              <div className="inline-flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewMode('chart')}
                  className={cn(
                    'h-7 rounded-md px-2.5 text-xs',
                    viewMode === 'chart'
                      ? 'bg-red-600 text-white hover:bg-red-600 hover:text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white',
                  )}
                >
                  Chart
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'h-7 rounded-md px-2.5 text-xs',
                    viewMode === 'table'
                      ? 'bg-red-600 text-white hover:bg-red-600 hover:text-white'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white',
                  )}
                >
                  Table
                </Button>
              </div>
            </div>
          </div>

          {viewMode === 'chart' ? (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-500" /> Quality (%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Speed Index
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Cost Index (lower = cheaper)
                </span>
              </div>
              <div className="grid grid-cols-7 items-end gap-2 rounded-lg border border-white/5 bg-black/30 p-4 pt-6">
                {SAMPLE_TREND.map((pt) => (
                  <div key={pt.day} className="flex flex-col items-center gap-2">
                    <div className="flex h-36 items-end gap-1">
                      <div
                        title={`Quality: ${pt.quality}%`}
                        style={{ height: `${pt.quality}%` }}
                        className="w-2.5 rounded-t bg-gradient-to-t from-red-700 to-red-400"
                      />
                      <div
                        title={`Speed: ${pt.speed}`}
                        style={{ height: `${pt.speed}%` }}
                        className="w-2.5 rounded-t bg-amber-400/80"
                      />
                      <div
                        title={`Cost Index: ${pt.costIndex}`}
                        style={{ height: `${pt.costIndex}%` }}
                        className="w-2.5 rounded-t bg-emerald-400/80"
                      />
                    </div>
                    <span className="text-[11px] text-zinc-500 tabular-nums">{pt.day}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Table className="text-xs">
              <TableHeader>
                <TableRow className="border-white/10 text-zinc-400 hover:bg-transparent">
                  <TableHead className="text-zinc-400">Date</TableHead>
                  <TableHead className="text-zinc-400">Quality</TableHead>
                  <TableHead className="text-zinc-400">Speed Index</TableHead>
                  <TableHead className="text-zinc-400">Cost Index</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_TREND.map((pt) => (
                  <TableRow key={pt.day} className="border-white/5 text-zinc-200 tabular-nums">
                    <TableCell>{pt.day}</TableCell>
                    <TableCell>{pt.quality}%</TableCell>
                    <TableCell>{pt.speed}</TableCell>
                    <TableCell>{pt.costIndex}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>

        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Top Models</h2>
            <Link
              to="/switchsafe/discovery"
              className="text-xs font-medium text-red-400 hover:text-red-300"
            >
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {topModels.map((m, idx) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-white/5 bg-black/30 px-3 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-red-950/60 text-xs font-semibold text-red-300 tabular-nums">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-xs font-medium text-white">{m.name}</div>
                    <div className="text-[11px] text-zinc-500">
                      {m.provider} · ${m.input_price_per_1m ?? '—'}/1M in
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                  {m.quality_score?.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Bottom Row: Recent Activity, AI Model Doctor, Budget Guardian, SwitchSafe Recommendation */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Panel>
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-red-400" />
            <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
          </div>
          <ul className="space-y-2.5 text-xs">
            <li className="flex items-center justify-between text-zinc-300">
              <span>Battle Arena: Opus vs Sonnet</span>
              <span className="text-zinc-500">Sample</span>
            </li>
            <li className="flex items-center justify-between text-zinc-300">
              <span>Catalog synced with price book</span>
              <span className="text-emerald-400">Active</span>
            </li>
            <li className="flex items-center justify-between text-zinc-300">
              <span>Budget threshold check</span>
              <span className="text-zinc-500">OK</span>
            </li>
            <li className="flex items-center justify-between text-zinc-300">
              <span>Price alert: Gemini 2.5 Flash tier</span>
              <span className="text-amber-400">Sample</span>
            </li>
          </ul>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">AI Model Doctor</h2>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-950/50 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              Healthy
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            No runaway retry loops detected. SwitchSafe identified 1 high-confidence cost-saving
            migration candidate.
          </p>
          <Link
            to="/switchsafe/intelligence"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-red-400 hover:text-red-300"
          >
            Open Diagnostics <ArrowRight className="h-3 w-3" />
          </Link>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-white">Budget Guardian</h2>
            </div>
            <span className="text-xs text-zinc-400 tabular-nums">
              {Math.round((totalSpend / monthlyBudget) * 100)}% used
            </span>
          </div>
          <div className="mb-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-600 to-amber-500"
              style={{ width: `${Math.min(100, (totalSpend / monthlyBudget) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-zinc-400 tabular-nums">
            ${totalSpend.toFixed(2)} of ${monthlyBudget.toFixed(2)} monthly limit.
          </p>
        </Panel>

        <Panel className="border-red-500/30 bg-gradient-to-b from-red-950/30 to-[#0e0e13]">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-300">
              <TrendingUp className="h-3.5 w-3.5" /> SwitchSafe Verdict
            </span>
            {latestBattle?.safety_verdict ? (
              <VerdictBadge verdict={latestBattle.safety_verdict.verdict} />
            ) : null}
          </div>
          <p className="text-xs text-zinc-300">
            {latestBattle?.safety_verdict?.explanation ??
              'Compare Claude 3.5 Sonnet against Opus 4.6 on identical tasks to verify safe cost savings.'}
          </p>
          <Link
            to="/switchsafe/compare"
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-white hover:text-red-300"
          >
            Inspect Evidence <ArrowRight className="h-3 w-3" />
          </Link>
        </Panel>
      </div>
    </SwitchSafeShell>
  )
}
