import {
  Activity,
  AlertOctagon,
  Camera,
  Download,
  FileText,
  Layers,
  Lock,
  Radar,
  SearchCode,
  Server,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Checkbox } from '@nasiko/ui/primitives/checkbox'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
import { Slider } from '@nasiko/ui/primitives/slider'
import { Textarea } from '@nasiko/ui/primitives/textarea'
import { usePrivacyScan, useSwitchSafeBattles } from './api'
import { Panel, ProvenanceBadge, SwitchSafeShell } from './SwitchSafeShell'

type IntelTab =
  | 'doctor'
  | 'detective'
  | 'privacy'
  | 'vision'
  | 'monitor'
  | 'analytics'
  | 'forecasting'
  | 'security'
  | 'context'
  | 'releases'

const FAILURE_CATEGORIES = [
  { name: 'Failed Tests', count: 14, language: 'Rust', model: 'GPT-4o mini' },
  { name: 'Compilation Errors', count: 7, language: 'Rust', model: 'Claude Haiku 4.5' },
  { name: 'Hallucinated APIs', count: 5, language: 'TypeScript', model: 'GPT-4o mini' },
  { name: 'Agent Loops / Timeouts', count: 3, language: 'Python', model: 'Gemini 2.5 Flash' },
]

export function SwitchSafeIntelligencePage() {
  const [tab, setTab] = useState<IntelTab>('doctor')
  const [monthlyTasks, setMonthlyTasks] = useState(1000)
  const [privacyInput, setPrivacyInput] = useState(
    'OPENAI_API_KEY=sk-samplekey1234567890abcdef\nGITHUB_TOKEN=ghp_1234567890abcdef123456',
  )
  const [visionConsent, setVisionConsent] = useState(false)
  const [visionFileName, setVisionFileName] = useState('')
  const { data: battles = [] } = useSwitchSafeBattles()
  const privacyScanMut = usePrivacyScan()

  const exportMarkdownReport = () => {
    const latest = battles[0]
    const md = [
      '# SwitchSafe AI — Evaluation & Switch Safety Report',
      '',
      `- Generated: ${new Date().toISOString()}`,
      `- Provenance: ${latest?.is_sample ? 'Illustrative Sample' : 'Measured (Nasiko)'}`,
      latest?.safety_verdict
        ? `- Verdict: **${latest.safety_verdict.verdict}** (${latest.safety_verdict.cost_savings_pct}% savings, ${latest.safety_verdict.sample_size} tasks, 95% CI [${latest.safety_verdict.ci_95_low_pct}%, ${latest.safety_verdict.ci_95_high_pct}%])`
        : '- Verdict: Pending',
      '',
      '## Failure Intelligence Summary',
      ...FAILURE_CATEGORIES.map(
        (f) => `- **${f.name}**: ${f.count} occurrences (${f.language}, ${f.model})`,
      ),
    ].join('\n')

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'switchsafe-report.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <SwitchSafeShell
      title="Intelligence & Reports"
      subtitle="Model Doctor diagnostics, failure intelligence, cost forecasting, security audits, and exportable reports."
      provenance="sample"
      actions={
        <Button
          type="button"
          onClick={exportMarkdownReport}
          className="h-9 gap-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 px-3.5 text-xs font-semibold text-white hover:brightness-110"
        >
          <Download className="h-3.5 w-3.5" />
          Export Report (.md)
        </Button>
      }
    >
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#121218] p-1.5">
        {(
          [
            { id: 'doctor', label: 'Model Doctor', icon: Activity },
            { id: 'detective', label: 'Spending Detective', icon: SearchCode },
            { id: 'privacy', label: 'Privacy Vault', icon: Lock },
            { id: 'vision', label: 'AI Vision Studio', icon: Camera },
            { id: 'monitor', label: 'Provider Monitor', icon: Server },
            { id: 'analytics', label: 'Analytics', icon: TrendingUp },
            { id: 'forecasting', label: 'Forecasting', icon: FileText },
            { id: 'security', label: 'Security', icon: ShieldAlert },
            { id: 'context', label: 'Context Intelligence', icon: Layers },
            { id: 'releases', label: 'Release Tracker', icon: Radar },
          ] as const
        ).map((t) => {
          const Icon = t.icon
          return (
            <Button
              key={t.id}
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setTab(t.id)}
              className={cn(
                'h-8 gap-1.5 rounded-lg px-3 text-xs font-medium',
                tab === t.id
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

      {tab === 'doctor' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-2 text-xs font-medium text-zinc-400">Model Health Score</div>
            <div className="text-5xl font-bold text-emerald-400 tabular-nums">92.4%</div>
            <div className="mt-1 text-xs text-emerald-300">Healthy · +2.1% vs last period</div>
            <div className="mt-4">
              <ProvenanceBadge provenance="sample" />
            </div>
          </Panel>

          <Panel className="lg:col-span-2">
            <div className="mb-3 flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-red-400" />
              <h2 className="text-sm font-semibold text-white">Failure Intelligence Breakdown</h2>
            </div>
            <div className="space-y-2.5">
              {FAILURE_CATEGORIES.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">{f.name}</div>
                    <div className="text-zinc-500">
                      Most affected: {f.language} · {f.model}
                    </div>
                  </div>
                  <span className="rounded bg-red-950/60 px-2 py-0.5 font-semibold text-red-300 tabular-nums">
                    {f.count}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      ) : null}

      {tab === 'detective' ? (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">AI Spending Detective</h2>
            <ProvenanceBadge provenance="sample" />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
            <div className="rounded-lg border border-white/10 bg-black/30 p-4">
              <div className="text-zinc-400">Premium Overuse Detected</div>
              <div className="mt-1 text-xl font-bold text-amber-400 tabular-nums">38% of calls</div>
              <p className="mt-1 text-zinc-400">
                Simple unit-test tasks sent to Claude Opus 4.6 instead of Haiku 4.5 / Flash.
              </p>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-4">
              <div className="text-zinc-400">Retry Waste</div>
              <div className="mt-1 text-xl font-bold text-red-400 tabular-nums">$14.20/mo</div>
              <p className="mt-1 text-zinc-400">
                Repeated compilation retries on un-scoped prompts.
              </p>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4">
              <div className="text-emerald-300">Recommended Action</div>
              <div className="mt-1 text-xl font-bold text-emerald-400 tabular-nums">Save $42.30/mo</div>
              <p className="mt-1 text-zinc-300">
                Route routine coding tasks to Claude 3.5 Sonnet or Gemini 2.5 Flash.
              </p>
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === 'privacy' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel className="space-y-3">
            <Label htmlFor="privacy-scan-input" className="text-sm font-semibold text-white">
              Personal AI Privacy Vault — Secret Scanner
            </Label>
            <Textarea
              id="privacy-scan-input"
              rows={5}
              value={privacyInput}
              onChange={(e) => setPrivacyInput(e.target.value)}
              className="rounded-lg border-white/10 bg-black/40 font-mono text-xs text-zinc-200"
            />
            <Button
              type="button"
              disabled={privacyScanMut.isPending}
              onClick={() => privacyScanMut.mutate(privacyInput)}
              className="rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
            >
              {privacyScanMut.isPending ? 'Scanning…' : 'Scan & Redact Secrets'}
            </Button>
            {privacyScanMut.isError ? (
              <p className="text-xs text-red-400">
                Secret scan failed. Check your session or backend connection.
              </p>
            ) : null}
          </Panel>
          <Panel className="space-y-3">
            <h2 className="text-sm font-semibold text-white">Redacted Output</h2>
            {privacyScanMut.data ? (
              <div className="space-y-2 text-xs">
                <div className="text-amber-300">
                  Findings: {privacyScanMut.data.findings_count} (
                  {privacyScanMut.data.categories.join(', ') || 'none'})
                </div>
                <pre className="whitespace-pre-wrap rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-emerald-300">
                  {privacyScanMut.data.redacted_text}
                </pre>
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Run a scan to detect and redact API keys, GitHub tokens, AWS keys, and Bearer JWTs
                before sending prompts to external models.
              </p>
            )}
          </Panel>
        </div>
      ) : null}

      {tab === 'vision' ? (
        <Panel className="space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-white">AI Vision Studio</h2>
          <p className="text-zinc-400">
            Upload a code screenshot, error trace, or architecture diagram to convert it into a
            structured evaluation task. Explicit consent is required before processing any file.
          </p>
          <div className="flex items-center gap-2">
            <Checkbox
              id="vision-consent"
              checked={visionConsent}
              onCheckedChange={(v) => setVisionConsent(v === true)}
            />
            <Label htmlFor="vision-consent" className="text-zinc-300">
              I consent to processing the selected image locally / via configured vision model
            </Label>
          </div>
          <Input
            type="file"
            accept="image/*"
            disabled={!visionConsent}
            aria-label="Upload screenshot or diagram"
            onChange={(e) => setVisionFileName(e.target.files?.[0]?.name ?? '')}
            className="max-w-sm rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
          />
          {visionFileName ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-emerald-300">
              Ready to extract structured task from: <strong>{visionFileName}</strong>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {tab === 'analytics' ? (
        <Panel className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Cost & Quality Analytics</h2>
          <p className="text-xs text-zinc-400">
            Tracks cost per successful task across providers, retry spend, and token efficiency.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs">
              <div className="text-zinc-400">Anthropic Share</div>
              <div className="mt-1 text-xl font-semibold text-white tabular-nums">52%</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs">
              <div className="text-zinc-400">OpenAI Share</div>
              <div className="mt-1 text-xl font-semibold text-white tabular-nums">31%</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs">
              <div className="text-zinc-400">Google Gemini Share</div>
              <div className="mt-1 text-xl font-semibold text-white tabular-nums">17%</div>
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === 'forecasting' ? (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">What-If Monthly Savings Simulator</h2>
            <ProvenanceBadge provenance="estimated" />
          </div>
          <div className="max-w-md space-y-2 text-xs">
            <Label htmlFor="monthly-tasks-slider" className="text-zinc-400">
              Projected Monthly Coding Tasks:{' '}
              <strong className="text-white tabular-nums">{monthlyTasks}</strong>
            </Label>
            <Slider
              id="monthly-tasks-slider"
              min={100}
              max={10000}
              step={100}
              value={[monthlyTasks]}
              onValueChange={(v) => {
                const next = Array.isArray(v) ? v[0] : v
                if (typeof next === 'number') setMonthlyTasks(next)
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-black/30 p-4 text-xs">
              <div className="text-zinc-400">Baseline (Claude Opus 4.6)</div>
              <div className="mt-1 text-2xl font-bold text-white tabular-nums">
                ${(monthlyTasks * 0.09).toFixed(2)}/mo
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs">
              <div className="text-emerald-300">Switched (Claude 3.5 Sonnet)</div>
              <div className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
                ${(monthlyTasks * 0.054).toFixed(2)}/mo (Save ${(monthlyTasks * 0.036).toFixed(2)})
              </div>
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === 'security' ? (
        <Panel className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Security & Privacy Centre</h2>
          <p className="text-xs text-zinc-400">
            Nasiko keeps provider API keys encrypted at rest (AES-256-GCM) and isolates eval
            containers with no external network access during grading.
          </p>
        </Panel>
      ) : null}

      {tab === 'context' ? (
        <Panel className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Context Window Intelligence</h2>
          <p className="text-xs text-zinc-400">
            Gemini 2.5 Pro & Flash (1M tokens) handle repository-wide context; Claude 3.5 Sonnet
            & Opus 4.6 provide 200k context with prompt caching.
          </p>
        </Panel>
      ) : null}

      {tab === 'releases' ? (
        <Panel className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Model Release Tracker</h2>
          <p className="text-xs text-zinc-400">
            Tracks model catalog updates synced from Nasiko&apos;s provider catalog and pricing book.
          </p>
        </Panel>
      ) : null}

      {tab === 'monitor' ? (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Provider Availability Monitor</h2>
            <ProvenanceBadge provenance="sample" />
          </div>
          <p className="text-xs text-zinc-400">
            Illustrative provider health and latency telemetry. Connect live Nasiko router health
            checks for real-time endpoint status.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            {[
              { provider: 'Anthropic', status: 'Operational', p95: '1.35s', uptime: '99.95%' },
              { provider: 'OpenAI', status: 'Operational', p95: '1.20s', uptime: '99.92%' },
              { provider: 'Google Gemini', status: 'Operational', p95: '0.95s', uptime: '99.96%' },
            ].map((row) => (
              <div
                key={row.provider}
                className="rounded-lg border border-white/10 bg-black/30 p-3 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{row.provider}</span>
                  <span className="text-emerald-400">{row.status}</span>
                </div>
                <div className="text-zinc-400 tabular-nums">
                  p95: {row.p95} · Uptime: {row.uptime}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}
    </SwitchSafeShell>
  )
}
