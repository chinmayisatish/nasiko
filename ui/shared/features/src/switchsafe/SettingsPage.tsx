import { FolderGit2, KeyRound, Shield, Sliders, Trash2, UserCheck, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import { Checkbox } from '@nasiko/ui/primitives/checkbox'
import { Input } from '@nasiko/ui/primitives/input'
import { Label } from '@nasiko/ui/primitives/label'
import { Textarea } from '@nasiko/ui/primitives/textarea'
import {
  useCreateProject,
  useDeleteAccount,
  useDeleteProject,
  useLogoutAllDevices,
  useProjects,
  useSwitchSafeAccount,
  useSwitchSafeSessions,
  useSwitchSafeSettings,
  useUpdateSwitchSafeSettings,
} from './api'
import { Panel, SwitchSafeShell } from './SwitchSafeShell'
import type { SwitchSafeSettings } from './types'

type SettingsTab =
  | 'profile'
  | 'account'
  | 'projects'
  | 'wallet'
  | 'integrations'
  | 'api'
  | 'billing'
  | 'security'

export function SwitchSafeSettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('profile')
  const { data: settings } = useSwitchSafeSettings()
  const updateMut = useUpdateSwitchSafeSettings()

  const [draft, setDraft] = useState<Partial<SwitchSafeSettings>>({})
  const [savedMsg, setSavedMsg] = useState('')
  const { data: projects = [] } = useProjects()
  const createProjectMut = useCreateProject()
  const deleteProjectMut = useDeleteProject()
  const { data: account } = useSwitchSafeAccount()
  const { data: sessions = [] } = useSwitchSafeSessions()
  const logoutAllMut = useLogoutAllDevices()
  const deleteAccountMut = useDeleteAccount()
  const [projName, setProjName] = useState('')
  const [projArch, setProjArch] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [walletBalance, setWalletBalance] = useState(25.0)
  const [confirmTopup, setConfirmTopup] = useState(false)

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
            { id: 'account', label: 'Account & Sessions', icon: UserCheck },
            { id: 'projects', label: 'Project Memory', icon: FolderGit2 },
            { id: 'wallet', label: 'AI Wallet', icon: Wallet },
            { id: 'integrations', label: 'Integrations', icon: Sliders },
            { id: 'api', label: 'API Configuration', icon: KeyRound },
            { id: 'billing', label: 'Budget Guardian', icon: Wallet },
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
          {tab === 'account' ? (
            <div className="space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-white">Account, Verification & Sessions</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                  <div className="text-zinc-400">Email</div>
                  <div className="mt-1 font-medium text-white">
                    {account?.email ?? 'Not linked'}{' '}
                    {account?.email_verified ? (
                      <span className="text-emerald-400">(Verified)</span>
                    ) : null}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                  <div className="text-zinc-400">Mobile Phone</div>
                  <div className="mt-1 font-medium text-white">
                    {account?.phone_e164 ?? 'Not linked'}{' '}
                    {account?.phone_verified ? (
                      <span className="text-emerald-400">(Verified)</span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="font-medium text-zinc-300">Active Sessions ({sessions.length})</div>
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                  >
                    <span className="text-zinc-200">{s.device_label}</span>
                    <span className="text-zinc-500">{s.ip_address}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => logoutAllMut.mutate()}
                  className="rounded-lg border-white/10 bg-white/5 text-xs text-zinc-200"
                >
                  Sign Out All Devices
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (confirmDelete) {
                      deleteAccountMut.mutate()
                      setConfirmDelete(false)
                    } else {
                      setConfirmDelete(true)
                    }
                  }}
                  className="rounded-lg text-xs"
                >
                  {confirmDelete ? 'Click Again to Confirm Account Deletion' : 'Delete Account'}
                </Button>
                {logoutAllMut.isSuccess ? (
                  <p className="w-full text-emerald-400">All active sessions revoked.</p>
                ) : null}
                {logoutAllMut.isError || deleteAccountMut.isError ? (
                  <p className="w-full text-red-400">
                    Account action failed. Please sign in and retry.
                  </p>
                ) : null}
                {deleteAccountMut.isSuccess ? (
                  <p className="w-full text-amber-300">Account profile deleted.</p>
                ) : null}
              </div>
            </div>
          ) : tab === 'projects' ? (
            <div className="space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-white">Personal Project Memory</h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Input
                  type="text"
                  aria-label="Project name"
                  placeholder="Project name (e.g. Nasiko Backend)"
                  value={projName}
                  onChange={(e) => setProjName(e.target.value)}
                  className="h-9 rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
                />
                <Button
                  type="button"
                  onClick={() => {
                    if (!projName.trim()) return
                    createProjectMut.mutate({
                      name: projName.trim(),
                      architecture_notes: projArch.trim(),
                      coding_preferences: 'Rust 2024 + React 19 TypeScript',
                      instructions: 'Keep functions small and verified.',
                    })
                    setProjName('')
                    setProjArch('')
                  }}
                  className="rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Save Project Workspace
                </Button>
              </div>
              <Textarea
                rows={2}
                aria-label="Architecture notes"
                placeholder="Architecture notes & project conventions..."
                value={projArch}
                onChange={(e) => setProjArch(e.target.value)}
                className="rounded-lg border-white/10 bg-black/40 text-xs text-zinc-200"
              />
              <div className="space-y-2">
                {projects.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                  >
                    <div>
                      <div className="font-semibold text-white">{p.name}</div>
                      <div className="text-zinc-400">{p.architecture_notes || p.coding_preferences}</div>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => deleteProjectMut.mutate(p.id)}
                      className="h-7 w-7 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
                {createProjectMut.isError ? (
                  <p className="text-red-400">Failed to save project workspace.</p>
                ) : null}
              </div>
            </div>
          ) : tab === 'wallet' ? (
            <div className="space-y-4 text-xs">
              <h2 className="text-sm font-semibold text-white">AI Wallet & Prepaid Credits (Demo)</h2>
              <div className="rounded-lg border border-white/10 bg-black/30 p-4">
                <div className="text-zinc-400">Available Evaluation Credits</div>
                <div className="mt-1 text-2xl font-bold text-white tabular-nums">
                  ${walletBalance.toFixed(2)} USD (₹{(walletBalance * 84).toFixed(0)} INR)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="confirm-topup"
                  checked={confirmTopup}
                  onCheckedChange={(v) => setConfirmTopup(v === true)}
                />
                <Label htmlFor="confirm-topup" className="text-zinc-300">
                  I confirm adding $25.00 demo evaluation credit (no real card charged)
                </Label>
              </div>
              <Button
                type="button"
                disabled={!confirmTopup}
                onClick={() => {
                  setWalletBalance((b) => b + 25)
                  setConfirmTopup(false)
                }}
                className="rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
              >
                Add $25.00 Credit
              </Button>
            </div>
          ) : tab === 'integrations' ? (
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
                {updateMut.isError ? (
                  <span className="text-red-400">Failed to save settings. Check your session.</span>
                ) : null}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </SwitchSafeShell>
  )
}
