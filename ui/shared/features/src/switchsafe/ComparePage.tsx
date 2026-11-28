import {
  Award,
  Bot,
  Check,
  FlaskConical,
  GitBranch,
  History,
  Play,
  Plus,
  Route as RouteIcon,
  ShieldAlert,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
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
import { Textarea } from '@nasiko/ui/primitives/textarea'
import {
  useAutopilotPolicy,
  useCreateBattle,
  useCreateBenchmark,
  useEvaluateSwitchSafety,
  useRecommendModels,
  useRouteTask,
  useSwitchSafeBattles,
  useSwitchSafeBenchmarks,
  useSwitchSafeCatalog,
  useSwitchSafeSettings,
  useUpdateAutopilotPolicy,
} from './api'
import { evaluateSwitchSafetyLocal } from './safety'
import { Panel, ProvenanceBadge, SwitchSafeShell, VerdictBadge } from './SwitchSafeShell'
import type { BattleModelResult } from './types'

type TabId =
  | 'battle'
  | 'finder'
  | 'autopilot'
  | 'agents'
  | 'playground'
  | 'optimizer'
  | 'benchmarks'
  | 'github'
  | 'history'

const LANGUAGES = ['Rust', 'Python', 'TypeScript', 'JavaScript', 'Go'] as const
const TASK_TYPES = [
  'Bug Fixing',
  'Feature Implementation',
  'Refactoring',
  'Testing',
  'Architecture',
] as const

export function SwitchSafeComparePage() {
  const [activeTab, setActiveTab] = useState<TabId>('battle')
  const { data: catalog = [] } = useSwitchSafeCatalog()
  const { data: battles = [] } = useSwitchSafeBattles()
  const { data: benchmarks = [] } = useSwitchSafeBenchmarks()
  const { data: settings } = useSwitchSafeSettings()

  const recommendMut = useRecommendModels()
  const safetyMut = useEvaluateSwitchSafety()
  const createBattleMut = useCreateBattle()
  const createBenchMut = useCreateBenchmark()
  const { data: autopilotPolicy } = useAutopilotPolicy()
  const updateAutopilotMut = useUpdateAutopilotPolicy()
  const routeTaskMut = useRouteTask()
  const [approvedAgent, setApprovedAgent] = useState<string | null>(null)

  const models = useMemo(() => catalog.filter((c) => c.kind === 'model'), [catalog])
  const [selectedModels, setSelectedModels] = useState<string[]>([
    'claude-opus-4-6',
    'claude-3-5-sonnet',
    'gemini-2.5-pro',
  ])
  const [taskType, setTaskType] = useState<(typeof TASK_TYPES)[number]>('Bug Fixing')
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>('Rust')
  const [taskPrompt, setTaskPrompt] = useState(
    'Fix race condition in async job queue heartbeat and add regression test.',
  )
  const [minSamplesOverride, setMinSamplesOverride] = useState<number | null>(null)
  const [maxDropOverride, setMaxDropOverride] = useState<number | null>(null)
  const minSamples = minSamplesOverride ?? settings?.min_sample_size ?? 10
  const maxDropPct = maxDropOverride ?? settings?.max_quality_drop_pct ?? 5.0
  const [sampleCount, setSampleCount] = useState(25)

  const [finderPriority, setFinderPriority] = useState<'quality' | 'cost' | 'speed'>('quality')
  const [finderBudget, setFinderBudget] = useState<'low' | 'medium' | 'high'>('medium')
  const [finderEnv, setFinderEnv] = useState('Claude Code')

  const [rawPrompt, setRawPrompt] = useState(
    'Please fix the bug in the auth handler and make sure all tests pass.',
  )
  const optimizedPrompt = useMemo(() => {
    const trimmed = rawPrompt.trim()
    return `Task (${language} / ${taskType}): ${trimmed}\nConstraints: Keep diff minimal, preserve public APIs, add unit tests, and run cargo/vitest checks.`
  }, [rawPrompt, language, taskType])

  const [benchName, setBenchName] = useState('')
  const [benchTaskTitle, setBenchTaskTitle] = useState('')
  const [ghRepo, setGhRepo] = useState('chinmayisatish/nasiko')
  const [ghSynced, setGhSynced] = useState(false)

  const battleResults: BattleModelResult[] = useMemo(() => {
    const picked = models.filter((m) => selectedModels.includes(m.id))
    return picked.map((m) => {
      const q = m.quality_score ?? 85
      const resolved = Math.round((q / 100) * sampleCount)
      const unitCost =
        (m.input_price_per_1m ?? 2.0) * 0.008 + (m.output_price_per_1m ?? 8.0) * 0.002
      const totalCost = Math.round(unitCost * sampleCount * 100) / 100
      return {
        model_id: m.id,
        name: m.name,
        provider: m.provider,
        resolved,
        total: sampleCount,
        quality_pct: Math.round((resolved / Math.max(1, sampleCount)) * 1000) / 10,
        speed_secs: Math.round(((m.avg_latency_ms ?? 1200) / 1000) * 10) / 10,
        cost_usd: totalCost,
        cost_per_success_usd: resolved > 0 ? Math.round((totalCost / resolved) * 1000) / 1000 : null,
        tokens_in: sampleCount * 8000,
        tokens_out: sampleCount * 2000,
        retries: q < 90 ? 4 : 1,
        reliability_pct: q >= 92 ? 98.5 : 93.2,
        provenance: 'sample',
      }
    })
  }, [models, selectedModels, sampleCount])

  const baseline = battleResults[0]
  const cheapest = useMemo(() => {
    if (battleResults.length < 2) return undefined
    return [...battleResults].slice(1).sort((a, b) => a.cost_usd - b.cost_usd)[0]
  }, [battleResults])

  const liveSafety = useMemo(() => {
    if (!baseline || !cheapest) return null
    return evaluateSwitchSafetyLocal({
      baseline_model: baseline.name,
      candidate_model: cheapest.name,
      baseline_resolved: baseline.resolved,
      baseline_total: baseline.total,
      baseline_cost_usd: baseline.cost_usd,
      candidate_resolved: cheapest.resolved,
      candidate_total: cheapest.total,
      candidate_cost_usd: cheapest.cost_usd,
      min_sample_size: minSamples,
      max_quality_drop_pct: maxDropPct,
      expected_monthly_tasks: 1000,
    })
  }, [baseline, cheapest, minSamples, maxDropPct])

  const displayedSafety = safetyMut.data ?? liveSafety

  const toggleModel = (id: string) => {
    setSelectedModels((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev
      }
      return prev.length < 5 ? [...prev, id] : prev
    })
  }

  const handleRunBattle = () => {
    if (baseline && cheapest) {
      safetyMut.mutate({
        baseline_model: baseline.name,
        candidate_model: cheapest.name,
        baseline_resolved: baseline.resolved,
        baseline_total: baseline.total,
        baseline_cost_usd: baseline.cost_usd,
        candidate_resolved: cheapest.resolved,
        candidate_total: cheapest.total,
        candidate_cost_usd: cheapest.cost_usd,
        min_sample_size: minSamples,
        max_quality_drop_pct: maxDropPct,
        expected_monthly_tasks: 1000,
      })
    }
    createBattleMut.mutate({
      title: `${language} ${taskType} Battle`,
      task_prompt: taskPrompt,
      language,
      task_category: taskType,
      models: selectedModels,
    })
  }

  return (
    <SwitchSafeShell
      title="Comparison & Evaluation"
      subtitle="Compare 2–5 models on identical tasks, quantify cost per successful task, and verify switch safety."
      provenance="sample"
    >
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#121218] p-1.5">
        {(
          [
            { id: 'battle', label: 'Battle Arena', icon: Swords },
            { id: 'finder', label: 'AI Model Finder', icon: Sparkles },
            { id: 'autopilot', label: 'Autopilot Router', icon: RouteIcon },
            { id: 'agents', label: 'Agent Command Centre', icon: Bot },
            { id: 'playground', label: 'Playground', icon: Play },
            { id: 'optimizer', label: 'Prompt Optimizer', icon: Wand2 },
            { id: 'benchmarks', label: 'Custom Benchmarks', icon: FlaskConical },
            { id: 'github', label: 'GitHub Intelligence', icon: GitBranch },
            { id: 'history', label: 'History', icon: History },
          ] as const
        ).map((t) => {
          const Icon = t.icon
          return (
            <Button
              key={t.id}
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'h-8 gap-1.5 rounded-lg px-3 text-xs font-medium',
                activeTab === t.id
                  ? 'bg-red-600 text-white hover:bg-red-600 hover:text-white'
                  : 'text-zinc-400 hover:bg-white/5 hover:text-white',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </Button>
          )
        })}
      </div>

      {activeTab === 'battle' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Panel className="space-y-4 lg:col-span-3">
            <h2 className="text-sm font-semibold text-white">Select Models (2–5)</h2>
            <div className="space-y-2">
              {models.map((m) => {
                const checked = selectedModels.includes(m.id)
                return (
                  <Button
                    key={m.id}
                    type="button"
                    variant="outline"
                    onClick={() => toggleModel(m.id)}
                    className={cn(
                      'h-9 w-full justify-between rounded-lg px-3 text-left text-xs',
                      checked
                        ? 'border-red-500/60 bg-red-950/30 text-white hover:bg-red-950/40'
                        : 'border-white/10 bg-black/30 text-zinc-400 hover:bg-white/5 hover:text-white',
                    )}
                  >
                    <span>{m.name}</span>
                    {checked ? <Check className="h-3.5 w-3.5 text-red-400" /> : null}
                  </Button>
                )
              })}
            </div>

            <div className="space-y-3 border-t border-white/10 pt-3 text-xs">
              <div>
                <Label htmlFor="battle-task-type" className="mb-1 block text-zinc-400">
                  Task Type
                </Label>
                <Select
                  value={taskType}
                  onValueChange={(v) => setTaskType(v as (typeof TASK_TYPES)[number])}
                >
                  <SelectTrigger
                    id="battle-task-type"
                    className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="battle-language" className="mb-1 block text-zinc-400">
                  Programming Language
                </Label>
                <Select
                  value={language}
                  onValueChange={(v) => setLanguage(v as (typeof LANGUAGES)[number])}
                >
                  <SelectTrigger
                    id="battle-language"
                    className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="battle-samples" className="mb-1 block text-zinc-400">
                    Samples (n)
                  </Label>
                  <Input
                    id="battle-samples"
                    type="number"
                    min={1}
                    max={200}
                    value={sampleCount}
                    onChange={(e) => setSampleCount(Number(e.target.value) || 1)}
                    className="h-8 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200 tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="battle-min-samples" className="mb-1 block text-zinc-400">
                    Min Required
                  </Label>
                  <Input
                    id="battle-min-samples"
                    type="number"
                    min={1}
                    max={100}
                    value={minSamples}
                    onChange={(e) => setMinSamplesOverride(Number(e.target.value) || 1)}
                    className="h-8 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200 tabular-nums"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="battle-max-drop" className="mb-1 block text-zinc-400">
                  Max Quality Drop (%)
                </Label>
                <Input
                  id="battle-max-drop"
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={maxDropPct}
                  onChange={(e) => setMaxDropOverride(Number(e.target.value) || 0)}
                  className="h-8 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200 tabular-nums"
                />
              </div>
            </div>

            <Button
              type="button"
              onClick={handleRunBattle}
              className="w-full gap-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 py-2.5 text-xs font-semibold text-white shadow-sm shadow-red-950/50 hover:brightness-110"
            >
              <Swords className="h-3.5 w-3.5" />
              Run Battle & Check Safety
            </Button>
          </Panel>

          <Panel className="space-y-5 lg:col-span-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Results Comparison</h2>
                <p className="text-xs text-zinc-400">
                  {language} · {taskType} · n={sampleCount} tasks per model
                </p>
              </div>
              <ProvenanceBadge provenance="sample" />
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/5 bg-black/30 p-4 sm:grid-cols-3">
              <div>
                <div className="mb-2 text-xs font-medium text-zinc-400">
                  Quality / Pass Rate (%)
                </div>
                <div className="space-y-2">
                  {battleResults.map((r) => (
                    <div key={r.model_id} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-300 tabular-nums">
                        <span className="truncate">{r.name}</span>
                        <span>{r.quality_pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-red-600 to-rose-400"
                          style={{ width: `${r.quality_pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-zinc-400">
                  Latency (s, lower better)
                </div>
                <div className="space-y-2">
                  {battleResults.map((r) => (
                    <div key={r.model_id} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-300 tabular-nums">
                        <span className="truncate">{r.name}</span>
                        <span>{r.speed_secs}s</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-amber-400/85"
                          style={{ width: `${Math.min(100, (r.speed_secs / 2.5) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-zinc-400">Total Cost ($)</div>
                <div className="space-y-2">
                  {battleResults.map((r) => (
                    <div key={r.model_id} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-300 tabular-nums">
                        <span className="truncate">{r.name}</span>
                        <span>${r.cost_usd.toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-emerald-400/85"
                          style={{
                            width: `${Math.min(100, (r.cost_usd / Math.max(0.01, baseline?.cost_usd ?? 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <Table className="text-xs">
              <TableHeader>
                <TableRow className="border-white/10 text-zinc-400 hover:bg-transparent">
                  <TableHead className="text-zinc-400">Model</TableHead>
                  <TableHead className="text-zinc-400">Resolved</TableHead>
                  <TableHead className="text-zinc-400">Cost / Success</TableHead>
                  <TableHead className="text-zinc-400">Retries</TableHead>
                  <TableHead className="text-zinc-400">Reliability</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {battleResults.map((r) => (
                  <TableRow key={r.model_id} className="border-white/5 text-zinc-200 tabular-nums">
                    <TableCell className="font-medium text-white">{r.name}</TableCell>
                    <TableCell>
                      {r.resolved}/{r.total} ({r.quality_pct}%)
                    </TableCell>
                    <TableCell>
                      {r.cost_per_success_usd !== null ? `$${r.cost_per_success_usd}` : '—'}
                    </TableCell>
                    <TableCell>{r.retries}</TableCell>
                    <TableCell className="text-emerald-400">{r.reliability_pct}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>

          <Panel className="space-y-4 border-red-500/30 bg-gradient-to-b from-red-950/25 to-[#0e0e13] lg:col-span-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-white">Winner & Switch Safety</h2>
            </div>

            {displayedSafety ? (
              <div className="space-y-3">
                <VerdictBadge verdict={displayedSafety.verdict} />
                <div className="text-xs leading-relaxed text-zinc-300">
                  {displayedSafety.explanation}
                </div>

                <div className="space-y-2 rounded-lg border border-white/10 bg-black/40 p-3 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Baseline</span>
                    <span className="text-white">{displayedSafety.baseline_model}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Cheaper Candidate</span>
                    <span className="text-white">{displayedSafety.candidate_model}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Cost Savings</span>
                    <span className="font-semibold text-emerald-400">
                      {displayedSafety.cost_savings_pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Quality Delta</span>
                    <span className="text-zinc-200">
                      {displayedSafety.quality_delta_pct >= 0 ? '+' : ''}
                      {displayedSafety.quality_delta_pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">95% CI (Candidate)</span>
                    <span className="text-zinc-300">
                      [{displayedSafety.ci_95_low_pct.toFixed(1)}%,{' '}
                      {displayedSafety.ci_95_high_pct.toFixed(1)}%]
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Est. Monthly Savings</span>
                    <span className="font-semibold text-emerald-400">
                      ${displayedSafety.expected_monthly_savings_usd.toFixed(2)}/mo
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                Select at least 2 models to compute switch safety.
              </div>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'finder' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel className="space-y-4">
            <h2 className="text-sm font-semibold text-white">AI Model Recommendation Engine</h2>
            <div className="space-y-3 text-xs">
              <div>
                <Label htmlFor="finder-task-prompt" className="mb-1 block text-zinc-400">
                  Development Task
                </Label>
                <Textarea
                  id="finder-task-prompt"
                  rows={3}
                  value={taskPrompt}
                  onChange={(e) => setTaskPrompt(e.target.value)}
                  className="rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="finder-language" className="mb-1 block text-zinc-400">
                    Language
                  </Label>
                  <Select
                    value={language}
                    onValueChange={(v) => setLanguage(v as (typeof LANGUAGES)[number])}
                  >
                    <SelectTrigger
                      id="finder-language"
                      className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGES.map((l) => (
                        <SelectItem key={l} value={l}>
                          {l}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="finder-priority" className="mb-1 block text-zinc-400">
                    Priority
                  </Label>
                  <Select
                    value={finderPriority}
                    onValueChange={(v) => setFinderPriority(v as 'quality' | 'cost' | 'speed')}
                  >
                    <SelectTrigger
                      id="finder-priority"
                      className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="quality">Quality</SelectItem>
                      <SelectItem value="cost">Cost</SelectItem>
                      <SelectItem value="speed">Speed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="finder-budget" className="mb-1 block text-zinc-400">
                    Budget Tier
                  </Label>
                  <Select
                    value={finderBudget}
                    onValueChange={(v) => setFinderBudget(v as 'low' | 'medium' | 'high')}
                  >
                    <SelectTrigger
                      id="finder-budget"
                      className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low / Budget</SelectItem>
                      <SelectItem value="medium">Balanced</SelectItem>
                      <SelectItem value="high">Performance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="finder-env" className="mb-1 block text-zinc-400">
                    Agent / Environment
                  </Label>
                  <Select value={finderEnv} onValueChange={setFinderEnv}>
                    <SelectTrigger
                      id="finder-env"
                      className="h-8 w-full rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Claude Code">Claude Code</SelectItem>
                      <SelectItem value="Google Antigravity">Google Antigravity</SelectItem>
                      <SelectItem value="OpenAI Codex">OpenAI Codex</SelectItem>
                      <SelectItem value="Google AI Studio">Google AI Studio</SelectItem>
                      <SelectItem value="OpenCode">OpenCode</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                type="button"
                disabled={recommendMut.isPending}
                onClick={() =>
                  recommendMut.mutate({
                    task_description: taskPrompt,
                    language,
                    task_type: taskType,
                    budget_tier: finderBudget,
                    priority: finderPriority,
                    preferred_environment: finderEnv,
                  })
                }
                className="w-full rounded-lg bg-gradient-to-r from-red-600 to-rose-700 py-2.5 text-xs font-semibold text-white"
              >
                {recommendMut.isPending ? 'Analyzing…' : 'Find Best Model & Agent'}
              </Button>
              {recommendMut.isError ? (
                <p className="text-red-400">Failed to fetch model recommendations.</p>
              ) : null}
            </div>
          </Panel>

          <Panel className="lg:col-span-2">
            <h2 className="mb-4 text-sm font-semibold text-white">Recommendations</h2>
            {recommendMut.data ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    ['Best Overall', recommendMut.data.best_overall],
                    ['Best Budget', recommendMut.data.best_budget],
                    ['Best High-Performance', recommendMut.data.best_high_performance],
                    [`Best for ${language}`, recommendMut.data.best_for_language],
                    [`Best for ${taskType}`, recommendMut.data.best_for_task],
                    ['Best Compatible Agent', recommendMut.data.best_compatible_agent],
                  ] as const
                ).map(([label, rec]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs"
                  >
                    <div className="text-[11px] font-medium text-red-400">{label}</div>
                    <div className="mt-1 text-sm font-semibold text-white">{rec.name}</div>
                    <div className="text-zinc-400">
                      {rec.provider} · Agent: {rec.compatible_agent}
                    </div>
                    <p className="mt-2 text-[11px] text-zinc-400">{rec.rationale}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Configure your task, language, budget, and priority on the left and click{' '}
                <strong className="text-zinc-200">Find Best Model & Agent</strong>.
              </p>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'autopilot' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel className="space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-white">Autopilot Model Router Policy</h2>
            <p className="text-zinc-400">
              Automatically routes simple tasks to economical models and complex tasks to
              high-reliability models without exceeding your per-task cost ceiling.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">Simple Task Model</div>
                <div className="mt-1 font-semibold text-white">
                  {autopilotPolicy?.simple_model ?? 'gemini-2.5-flash'}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">Complex Task Model</div>
                <div className="mt-1 font-semibold text-white">
                  {autopilotPolicy?.complex_model ?? 'claude-3-5-sonnet'}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">Max Cost / Task</div>
                <div className="mt-1 font-semibold text-emerald-400 tabular-nums">
                  ${(autopilotPolicy?.max_cost_per_task_usd ?? 0.15).toFixed(2)}
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">Min Quality Score</div>
                <div className="mt-1 font-semibold text-white tabular-nums">
                  {(autopilotPolicy?.min_quality_score ?? 85).toFixed(0)}%
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                disabled={routeTaskMut.isPending}
                onClick={() => routeTaskMut.mutate({ task_prompt: taskPrompt, language })}
                className="rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
              >
                {routeTaskMut.isPending ? 'Routing…' : 'Test Routing Decision'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (autopilotPolicy) {
                    updateAutopilotMut.mutate({
                      ...autopilotPolicy,
                      enabled: !autopilotPolicy.enabled,
                    })
                  }
                }}
                className="rounded-lg border-white/10 bg-white/5 text-xs text-zinc-200"
              >
                {autopilotPolicy?.enabled ? 'Disable Autopilot' : 'Enable Autopilot'}
              </Button>
            </div>
          </Panel>
          <Panel className="space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-white">Routing Decision & Explanation</h2>
            {routeTaskMut.data ? (
              <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4">
                <div className="font-semibold text-white">
                  Selected: {routeTaskMut.data.selected_model} ({routeTaskMut.data.task_complexity})
                </div>
                <div className="text-zinc-300">{routeTaskMut.data.reason}</div>
                <div className="text-emerald-400 tabular-nums">
                  Est. Cost: ${routeTaskMut.data.estimated_cost_usd.toFixed(4)} · Within Limit:{' '}
                  {routeTaskMut.data.within_budget_limit ? 'Yes' : 'No'}
                </div>
              </div>
            ) : (
              <p className="text-zinc-400">
                Click <strong>Test Routing Decision</strong> to inspect how Autopilot routes your
                current task.
              </p>
            )}
          </Panel>
        </div>
      ) : null}

      {activeTab === 'agents' ? (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">AI Agent Command Centre</h2>
              <p className="text-xs text-zinc-400">
                Compare coding agents on identical tasks and require human approval before applying
                changes.
              </p>
            </div>
            <ProvenanceBadge provenance="sample" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { name: 'Claude Code', model: 'Claude 3.5 Sonnet', time: '42s', cost: '$0.054', tests: '12/12 passed' },
              { name: 'Google Antigravity', model: 'Gemini 2.5 Pro', time: '38s', cost: '$0.048', tests: '12/12 passed' },
              { name: 'OpenAI Codex', model: 'GPT-4o', time: '49s', cost: '$0.061', tests: '11/12 passed' },
            ].map((ag) => (
              <div key={ag.name} className="space-y-2 rounded-lg border border-white/10 bg-black/30 p-4 text-xs">
                <div className="font-semibold text-white">{ag.name}</div>
                <div className="text-zinc-400">Model: {ag.model}</div>
                <div className="text-zinc-300 tabular-nums">
                  {ag.time} · {ag.cost} · {ag.tests}
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setApprovedAgent(ag.name)}
                  className={cn(
                    'w-full rounded-lg text-xs',
                    approvedAgent === ag.name
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-red-600 text-white hover:bg-red-700',
                  )}
                >
                  {approvedAgent === ag.name ? 'Approved for Merge' : 'Approve & Apply Patch'}
                </Button>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {activeTab === 'playground' ? (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">AI Model Playground</h2>
            <ProvenanceBadge provenance="sample" />
          </div>
          <p className="text-xs text-zinc-400">
            Test the same prompt across your selected models. Connect live provider keys in
            Nasiko Settings → LLM router for live completions.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {battleResults.map((r) => (
              <div key={r.model_id} className="rounded-lg border border-white/10 bg-black/40 p-3">
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-white">
                  <span>{r.name}</span>
                  <span className="text-emerald-400">{r.speed_secs}s</span>
                </div>
                <div className="mb-2 text-[11px] text-zinc-500 tabular-nums">
                  Est. {(r.cost_usd / Math.max(1, r.total)).toFixed(4)} USD/call · {r.provider}
                </div>
                <pre className="whitespace-pre-wrap rounded bg-black/50 p-2 text-[11px] text-zinc-300">
                  {`// Sample preview for ${r.name}\n// Prompt: ${taskPrompt.slice(0, 64)}...`}
                </pre>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {activeTab === 'optimizer' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel className="space-y-3">
            <Label htmlFor="optimizer-raw-prompt" className="text-sm font-semibold text-white">
              Original Prompt
            </Label>
            <Textarea
              id="optimizer-raw-prompt"
              rows={5}
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              className="rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
            />
            <div className="text-xs text-zinc-400 tabular-nums">
              Estimated tokens: ~{Math.ceil(rawPrompt.length / 4)}
            </div>
          </Panel>
          <Panel className="space-y-3 border-red-500/25">
            <h2 className="text-sm font-semibold text-white">Optimized Structured Prompt</h2>
            <pre className="whitespace-pre-wrap rounded-lg border border-white/10 bg-black/40 p-3 text-xs text-emerald-300">
              {optimizedPrompt}
            </pre>
            <div className="text-xs text-zinc-400">
              Adds explicit language ({language}), task scope ({taskType}), and verification gates
              to reduce retry loops.
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'benchmarks' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel className="space-y-3">
            <h2 className="text-sm font-semibold text-white">Create Custom Benchmark</h2>
            <Input
              type="text"
              aria-label="Benchmark suite name"
              placeholder="Suite name (e.g. Auth Regression Suite)"
              value={benchName}
              onChange={(e) => setBenchName(e.target.value)}
              className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
            />
            <Input
              type="text"
              aria-label="First task title"
              placeholder="First task title"
              value={benchTaskTitle}
              onChange={(e) => setBenchTaskTitle(e.target.value)}
              className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
            />
            <Button
              type="button"
              onClick={() => {
                if (!benchName.trim()) return
                createBenchMut.mutate({
                  name: benchName.trim(),
                  description: `${language} ${taskType} suite`,
                  language,
                  task_category: taskType,
                  tasks: [
                    {
                      id: `task-${Date.now()}`,
                      title: benchTaskTitle.trim() || 'Sample verification task',
                      language,
                    },
                  ],
                })
                setBenchName('')
                setBenchTaskTitle('')
              }}
              className="w-full gap-1.5 rounded-lg bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700"
            >
              <Plus className="h-3.5 w-3.5" /> Save Benchmark Suite
            </Button>
          </Panel>
          <Panel className="lg:col-span-2">
            <h2 className="mb-3 text-sm font-semibold text-white">Saved Benchmark Suites</h2>
            <div className="space-y-2">
              {benchmarks.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{b.name}</div>
                    <div className="text-zinc-400">
                      {b.language} · {b.task_category} · {b.tasks.length} tasks
                    </div>
                  </div>
                  <span className="text-zinc-500">Custom</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {activeTab === 'github' ? (
        <Panel className="space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">GitHub Repository Intelligence</h2>
              <p className="text-zinc-400">
                Convert real repository issues and PRs into repeatable replay benchmark tasks
                (UI Demo — connect GitHub OAuth in Nasiko Evals for live ingestion).
              </p>
            </div>
            <ProvenanceBadge provenance="sample" />
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[220px]">
              <Label htmlFor="gh-repo-input" className="mb-1 block text-zinc-400">
                Repository (owner/repo)
              </Label>
              <Input
                id="gh-repo-input"
                type="text"
                value={ghRepo}
                onChange={(e) => setGhRepo(e.target.value)}
                className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
              />
            </div>
            <Button
              type="button"
              onClick={() => setGhSynced(true)}
              className="h-9 rounded-lg bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700"
            >
              Preview Issue Tasks
            </Button>
          </div>
          {ghSynced ? (
            <div className="space-y-2 rounded-lg border border-white/10 bg-black/30 p-3">
              <div className="font-semibold text-emerald-400">
                Sample tasks extracted for {ghRepo}
              </div>
              <div className="text-zinc-300">
                • Issue #142: Fix async queue heartbeat race condition (Rust)
              </div>
              <div className="text-zinc-300">
                • Issue #158: Add Wilson 95% CI guard on small sample sizes (TypeScript)
              </div>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {activeTab === 'history' ? (
        <Panel>
          <h2 className="mb-3 text-sm font-semibold text-white">Evaluation & Battle History</h2>
          <div className="space-y-2">
            {battles.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{b.title}</div>
                  <div className="text-zinc-400">
                    {b.language} · {b.task_category} · {b.models.join(' vs ')}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {b.safety_verdict ? <VerdictBadge verdict={b.safety_verdict.verdict} /> : null}
                  <ProvenanceBadge provenance={b.is_sample ? 'sample' : 'measured'} />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}
    </SwitchSafeShell>
  )
}
