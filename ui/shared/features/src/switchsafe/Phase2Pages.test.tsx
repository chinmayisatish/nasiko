import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SwitchSafeAuthPage } from './AuthPage'
import { SwitchSafeComparePage } from './ComparePage'
import { SwitchSafeIntelligencePage } from './IntelligencePage'
import { SwitchSafeSettingsPage } from './SettingsPage'

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    children,
    className,
  }: {
    to: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useRouterState: () => '/switchsafe',
}))

function wrap(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

// ─── AuthPage ───────────────────────────────────────────────────────────────

describe('SwitchSafe Phase 2 — AuthPage', () => {
  it('renders sign-in / create account / recover mode buttons', () => {
    wrap(<SwitchSafeAuthPage />)
    expect(screen.getByText('Sign In')).toBeInTheDocument()
    expect(screen.getByText('Create Account')).toBeInTheDocument()
    expect(screen.getByText('Recover')).toBeInTheDocument()
  })

  it('shows email input by default', () => {
    wrap(<SwitchSafeAuthPage />)
    expect(screen.getByLabelText('Email Address')).toBeInTheDocument()
  })

  it('shows phone input when Phone Number is clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeAuthPage />)
    await user.click(screen.getByRole('button', { name: /Phone Number/i }))
    expect(screen.getByLabelText('Mobile Number')).toBeInTheDocument()
  })

  it('hides password field in Recover mode', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeAuthPage />)
    await user.click(screen.getByRole('button', { name: /^Recover$/i }))
    expect(screen.queryByLabelText(/Password/i)).not.toBeInTheDocument()
  })

  it('shows OTP send button with correct label in recover mode', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeAuthPage />)
    await user.click(screen.getByRole('button', { name: /^Recover$/i }))
    expect(screen.getByRole('button', { name: /Send Recovery Code/i })).toBeInTheDocument()
  })
})

// ─── ComparePage — Autopilot & Agent tabs ───────────────────────────────────

describe('SwitchSafe Phase 2 — ComparePage new tabs', () => {
  it('renders Autopilot Router tab button', () => {
    wrap(<SwitchSafeComparePage />)
    expect(screen.getByRole('button', { name: /Autopilot Router/i })).toBeInTheDocument()
  })

  it('shows Autopilot policy panel when Autopilot Router is clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeComparePage />)
    await user.click(screen.getByRole('button', { name: /Autopilot Router/i }))
    expect(screen.getByText('Autopilot Model Router Policy')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Test Routing Decision/i })).toBeInTheDocument()
  })

  it('shows Agent Command Centre panel when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeComparePage />)
    await user.click(screen.getByRole('button', { name: /Agent Command Centre/i }))
    expect(screen.getByText('AI Agent Command Centre')).toBeInTheDocument()
    // Three coding agents should be listed
    expect(screen.getByText('Claude Code')).toBeInTheDocument()
    expect(screen.getByText('Google Antigravity')).toBeInTheDocument()
  })
})

// ─── IntelligencePage — Privacy Vault, Spending Detective ───────────────────

describe('SwitchSafe Phase 2 — IntelligencePage new tabs', () => {
  it('renders Privacy Vault tab button', () => {
    wrap(<SwitchSafeIntelligencePage />)
    expect(screen.getByRole('button', { name: /Privacy Vault/i })).toBeInTheDocument()
  })

  it('shows Privacy Vault scan panel when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeIntelligencePage />)
    await user.click(screen.getByRole('button', { name: /Privacy Vault/i }))
    expect(screen.getByRole('button', { name: /Scan & Redact Secrets/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Personal AI Privacy Vault — Secret Scanner')).toBeInTheDocument()
  })

  it('shows Spending Detective panel when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeIntelligencePage />)
    await user.click(screen.getByRole('button', { name: /Spending Detective/i }))
    expect(screen.getByText('AI Spending Detective')).toBeInTheDocument()
    expect(screen.getByText('Premium Overuse Detected')).toBeInTheDocument()
  })

  it('shows AI Vision Studio consent checkbox when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeIntelligencePage />)
    await user.click(screen.getByRole('button', { name: /AI Vision Studio/i }))
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByText(/I consent to processing/i)).toBeInTheDocument()
  })
})

// ─── SettingsPage — Account, Projects, Wallet tabs ──────────────────────────

describe('SwitchSafe Phase 2 — SettingsPage new tabs', () => {
  it('renders Account & Sessions tab button', () => {
    wrap(<SwitchSafeSettingsPage />)
    expect(screen.getByRole('button', { name: /Account & Sessions/i })).toBeInTheDocument()
  })

  it('shows account panel when Account & Sessions is clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeSettingsPage />)
    await user.click(screen.getByRole('button', { name: /Account & Sessions/i }))
    expect(screen.getByText('Account, Verification & Sessions')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sign Out All Devices/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Delete Account/i })).toBeInTheDocument()
  })

  it('shows Project Memory panel when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeSettingsPage />)
    await user.click(screen.getByRole('button', { name: /Project Memory/i }))
    expect(screen.getByText('Personal Project Memory')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Save Project Workspace/i })).toBeInTheDocument()
  })

  it('shows AI Wallet panel when clicked', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeSettingsPage />)
    await user.click(screen.getByRole('button', { name: /AI Wallet/i }))
    expect(screen.getByText(/AI Wallet & Prepaid Credits/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Add \$25\.00 Credit/i })).toBeInTheDocument()
  })

  it('delete account button shows confirmation text on second click', async () => {
    const user = userEvent.setup()
    wrap(<SwitchSafeSettingsPage />)
    await user.click(screen.getByRole('button', { name: /Account & Sessions/i }))
    const delBtn = screen.getByRole('button', { name: /Delete Account/i })
    await user.click(delBtn)
    expect(screen.getByText(/Click Again to Confirm Account Deletion/i)).toBeInTheDocument()
  })
})
