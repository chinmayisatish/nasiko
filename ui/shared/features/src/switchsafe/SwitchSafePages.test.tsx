import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SwitchSafeComparePage } from './ComparePage'
import { SwitchSafeDashboardPage } from './DashboardPage'
import { SwitchSafeDiscoveryPage } from './DiscoveryPage'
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
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

describe('SwitchSafe AI 5-Page Suite', () => {
  it('renders Dashboard page with KPIs and SwitchSafe verdict', () => {
    wrap(<SwitchSafeDashboardPage />)
    expect(screen.getByText('Welcome back')).toBeInTheDocument()
    expect(screen.getByText('Performance Overview')).toBeInTheDocument()
    expect(screen.getByText('AI Model Doctor')).toBeInTheDocument()
    expect(screen.getByText('Budget Guardian')).toBeInTheDocument()
  })

  it('renders AI Discovery page with category tabs', () => {
    wrap(<SwitchSafeDiscoveryPage />)
    expect(screen.getByRole('heading', { name: 'AI Discovery' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /AI Models/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Coding Agents/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Platforms/i })).toBeInTheDocument()
  })

  it('renders Comparison & Evaluation page with Battle Arena and AI Model Finder', () => {
    wrap(<SwitchSafeComparePage />)
    expect(screen.getByRole('heading', { name: 'Comparison & Evaluation' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Battle Arena/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /AI Model Finder/i })).toBeInTheDocument()
    expect(screen.getByText('Winner & Switch Safety')).toBeInTheDocument()
  })

  it('renders Intelligence & Reports page with Model Health Score', () => {
    wrap(<SwitchSafeIntelligencePage />)
    expect(screen.getByRole('heading', { name: 'Intelligence & Reports' })).toBeInTheDocument()
    expect(screen.getByText('Model Health Score')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Export Report/i })).toBeInTheDocument()
  })

  it('renders Workspace & Settings page with Budget Guardian controls', () => {
    wrap(<SwitchSafeSettingsPage />)
    expect(screen.getByRole('heading', { name: 'Workspace & Settings' })).toBeInTheDocument()
    expect(screen.getByText('Budget Guardian & Switch Safety Thresholds')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument()
  })
})
