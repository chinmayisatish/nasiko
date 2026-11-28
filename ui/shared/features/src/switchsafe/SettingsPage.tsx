import { KeyRound, Shield, Sliders, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Checkbox } from '@nasiko/ui/primitives/checkbox'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
import { useSwitchSafeSettings, useUpdateSwitchSafeSettings } from './api'
import { Panel, SwitchSafeShell } from './SwitchSafeShell'
import type { SwitchSafeSettings } from './types'

type SettingsTab = 'profile' | 'integrations' | 'api' | 'teams' | 'billing' | 'security'

export function SwitchSafeSettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('profile')
  const { data: settings } = useSwitchSafeSettings()
  const updateMut = useUpdateSwitchSafeSettings()

  const [draft, setDraft] = useState<Partial<SwitchSafeSettings>>({})
  const [savedMsg, setSavedMsg] = useState('')

  const monthlyBudget = draft.monthly_budget_usd ?? settings?.monthly_budget_usd ?? 500
  const alertsEnabled = draft.alerts_enabled ?? settings?.alerts_enabled ?? true
  const minSamples = draft.min_sample_size ?? settings?.min_sample_size ?? 10
  const maxDrop = draft.max_quality_drop_pct ?? settings?.max_quality_drop_pct ?? 5.0

  const handleSave = () => {
    updateMut.mutate(
      {
        monthly_budget_usd: monthlyBudget,
        alerts_enabled: alertsEnabled,
        min_sample_size: minSamples,
        max_quality_drop_pct: maxDrop,
        preferred_currency: 'USD',
      },
      {
        onSuccess: () => {
          setDraft({})
          setSavedMsg('Settings saved')
          setTimeout(() => setSavedMsg(''), 2500)
        },
      },
    )
  }

  return (
    <SwitchSafeShell
      title="Workspace & Settings"
      subtitle="Manage provider integrations, budget limits, switch-safety thresholds, and security policies."
      provenance="catalog"
    >
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#121218] p-1.5">
        {(
          [
            { id: 'profile', label: 'Profile & Overview', icon: Users },
            { id: 'integrations', label: 'Integrations', icon: Sliders },
            { id: 'api', label: 'API Configuration', icon: KeyRound },
            { id: 'billing', label: 'Billing & Budget', icon: Wallet },
            { id: 'security', label: 'Security', icon: Shield },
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-red-600 to-rose-800 text-sm font-bold text-white">
              SS
            </div>
            <div>
              <div className="text-sm font-semibold text-white">SwitchSafe Workspace</div>
              <div className="text-xs text-zinc-400">Nasiko OSS Control Plane</div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-3 text-xs text-zinc-400">
            Provider keys are managed server-side in Nasiko Secrets and never exposed to the
            browser.
          </div>
        </Panel>

        <Panel className="space-y-4 lg:col-span-2">
          {tab === 'integrations' ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-white">Connected Integrations</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { name: 'OpenAI', status: 'Configured via LLM Router' },
                  { name: 'Anthropic', status: 'Configured via LLM Router' },
                  { name: 'Google Gemini / AI Studio', status: 'Configured via LLM Router' },
                  { name: 'Claude Code / OpenCode', status: 'Nasiko Harness Integration' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs"
                  >
                    <div className="font-semibold text-white">{item.name}</div>
                    <div className="mt-1 text-emerald-400">{item.status}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : tab === 'api' ? (
            <div className="space-y-3 text-xs">
              <h2 className="text-sm font-semibold text-white">Masked API Configuration</h2>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">OPENAI_API_KEY</div>
                <div className="mt-1 font-mono text-zinc-200">sk-••••••••••••••••••••</div>
              </div>
              <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                <div className="text-zinc-400">ANTHROPIC_API_KEY</div>
                <div className="mt-1 font-mono text-zinc-200">sk-ant-••••••••••••••••</div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-white">
                Budget Guardian & Switch Safety Thresholds
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ss-monthly-budget" className="mb-1 block text-zinc-400">
                    Monthly Limit (USD)
                  </Label>
                  <Input
                    id="ss-monthly-budget"
                    type="number"
                    min={10}
                    value={monthlyBudget}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, monthly_budget_usd: Number(e.target.value) || 0 }))
                    }
                    className="h-9 rounded-lg border-white/10 bg-black/40 text-zinc-200 tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="ss-min-samples" className="mb-1 block text-zinc-400">
                    Min Sample Size
                  </Label>
                  <Input
                    id="ss-min-samples"
                    type="number"
                    min={1}
                    value={minSamples}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, min_sample_size: Number(e.target.value) || 1 }))
                    }
                    className="h-9 rounded-lg border-white/10 bg-black/40 text-zinc-200 tabular-nums"
                  />
                </div>
                <div>
                  <Label htmlFor="ss-max-drop" className="mb-1 block text-zinc-400">
                    Max Quality Drop (%)
                  </Label>
                  <Input
                    id="ss-max-drop"
                    type="number"
                    min={0}
                    step={0.5}
                    value={maxDrop}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, max_quality_drop_pct: Number(e.target.value) || 0 }))
                    }
                    className="h-9 rounded-lg border-white/10 bg-black/40 text-zinc-200 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="ss-alerts-enabled"
                  checked={alertsEnabled}
                  onCheckedChange={(v) => setDraft((d) => ({ ...d, alerts_enabled: v === true }))}
                />
                <Label htmlFor="ss-alerts-enabled" className="text-zinc-300">
                  Enable Budget Guardian threshold alerts
                </Label>
              </div>

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  onClick={handleSave}
                  className="rounded-lg bg-gradient-to-r from-red-600 to-rose-700 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  Save Changes
                </Button>
                {savedMsg ? <span className="text-emerald-400">{savedMsg}</span> : null}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </SwitchSafeShell>
  )
}
