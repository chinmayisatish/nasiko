import { http, HttpResponse, type HttpHandler } from 'msw'
import { evaluateSwitchSafetyLocal } from '@nasiko/features/switchsafe/safety'
import type {
  AccountProfile,
  AutopilotDecision,
  AutopilotPolicy,
  BattleRecord,
  CatalogEntry,
  CustomBenchmark,
  PrivacyScanResult,
  ProjectMemory,
  RecommendationRequest,
  SessionInfo,
  SwitchSafeSettings,
  SwitchSafetyRequest,
} from '@nasiko/features/switchsafe/types'

const SAMPLE_CATALOG: CatalogEntry[] = [
  {
    id: 'claude-opus-4-6',
    kind: 'model',
    name: 'Claude Opus 4.6',
    provider: 'anthropic',
    version: '4.6',
    description: 'Flagship reasoning and complex multi-file software engineering model.',
    available: true,
    input_price_per_1m: 5.0,
    output_price_per_1m: 25.0,
    context_window: 200000,
    capabilities: ['Code', 'Reasoning', 'Tool Use'],
    supported_languages: ['Rust', 'Python', 'TypeScript', 'Go', 'JavaScript'],
    task_categories: ['Architecture', 'Bug Fixing', 'Refactoring'],
    compatible_agents: ['Claude Code', 'Google Antigravity', 'OpenCode'],
    quality_score: 96.2,
    avg_latency_ms: 1800,
    provenance: 'catalog',
  },
  {
    id: 'claude-3-5-sonnet',
    kind: 'model',
    name: 'Claude 3.5 Sonnet',
    provider: 'anthropic',
    version: '3.5',
    description: 'Balanced coding performance and cost for daily engineering workflows.',
    available: true,
    input_price_per_1m: 3.0,
    output_price_per_1m: 15.0,
    context_window: 200000,
    capabilities: ['Code', 'Tool Use', 'Vision'],
    supported_languages: ['Python', 'TypeScript', 'Rust', 'Go', 'JavaScript'],
    task_categories: ['Bug Fixing', 'Feature Implementation', 'Testing'],
    compatible_agents: ['Claude Code', 'Google Antigravity', 'OpenCode'],
    quality_score: 94.8,
    avg_latency_ms: 1350,
    provenance: 'catalog',
  },
  {
    id: 'claude-haiku-4-5',
    kind: 'model',
    name: 'Claude Haiku 4.5',
    provider: 'anthropic',
    version: '4.5',
    description: 'High-speed, low-cost model ideal for targeted fixes and unit tests.',
    available: true,
    input_price_per_1m: 1.0,
    output_price_per_1m: 5.0,
    context_window: 200000,
    capabilities: ['Code', 'Fast'],
    supported_languages: ['Python', 'TypeScript', 'JavaScript', 'Rust'],
    task_categories: ['Unit Tests', 'Small Fixes'],
    compatible_agents: ['Claude Code', 'OpenCode'],
    quality_score: 88.4,
    avg_latency_ms: 720,
    provenance: 'catalog',
  },
  {
    id: 'gpt-4o',
    kind: 'model',
    name: 'GPT-4o',
    provider: 'openai',
    version: '4o',
    description: 'Versatile multimodal and coding model with strong tool calling.',
    available: true,
    input_price_per_1m: 2.5,
    output_price_per_1m: 10.0,
    context_window: 128000,
    capabilities: ['Code', 'Vision', 'Tool Use'],
    supported_languages: ['Python', 'TypeScript', 'JavaScript', 'Go', 'Rust'],
    task_categories: ['Feature Implementation', 'Debugging'],
    compatible_agents: ['OpenAI Codex', 'OpenCode', 'Google Antigravity'],
    quality_score: 93.9,
    avg_latency_ms: 1200,
    provenance: 'catalog',
  },
  {
    id: 'gemini-2.5-pro',
    kind: 'model',
    name: 'Gemini 2.5 Pro',
    provider: 'gemini',
    version: '2.5',
    description: 'Long-context reasoning model for repository-wide analysis and coding.',
    available: true,
    input_price_per_1m: 1.25,
    output_price_per_1m: 10.0,
    context_window: 1000000,
    capabilities: ['Code', 'Long Context', 'Multimodal'],
    supported_languages: ['Python', 'TypeScript', 'Go', 'Rust', 'JavaScript'],
    task_categories: ['Architecture', 'Code Review', 'Bug Fixing'],
    compatible_agents: ['Google Antigravity', 'Google AI Studio', 'OpenCode'],
    quality_score: 95.1,
    avg_latency_ms: 1500,
    provenance: 'catalog',
  },
  {
    id: 'gemini-2.5-flash',
    kind: 'model',
    name: 'Gemini 2.5 Flash',
    provider: 'gemini',
    version: '2.5',
    description: 'Fast, cost-effective 1M-context model for high-volume coding tasks.',
    available: true,
    input_price_per_1m: 0.3,
    output_price_per_1m: 2.5,
    context_window: 1000000,
    capabilities: ['Code', 'Long Context', 'Fast'],
    supported_languages: ['Python', 'TypeScript', 'JavaScript', 'Go'],
    task_categories: ['Feature Implementation', 'Testing'],
    compatible_agents: ['Google Antigravity', 'Google AI Studio', 'OpenCode'],
    quality_score: 90.5,
    avg_latency_ms: 690,
    provenance: 'catalog',
  },
  {
    id: 'claude-code',
    kind: 'agent',
    name: 'Claude Code',
    provider: 'anthropic',
    version: 'CLI',
    description: 'Terminal-native autonomous coding agent with full Nasiko session sync and replay eval support.',
    available: true,
    input_price_per_1m: null,
    output_price_per_1m: null,
    context_window: 200000,
    capabilities: ['Session Sync', 'Replay Evals', 'Model Routing'],
    supported_languages: ['Rust', 'Python', 'TypeScript', 'Go'],
    task_categories: ['End-to-End Coding'],
    compatible_agents: ['claude-opus-4-6', 'claude-3-5-sonnet', 'claude-haiku-4-5'],
    quality_score: 95.4,
    avg_latency_ms: null,
    provenance: 'catalog',
  },
  {
    id: 'google-antigravity',
    kind: 'agent',
    name: 'Google Antigravity',
    provider: 'google',
    version: '2.0',
    description: 'Agentic IDE and multi-agent coding environment supporting Gemini and Claude models.',
    available: true,
    input_price_per_1m: null,
    output_price_per_1m: null,
    context_window: 1000000,
    capabilities: ['Multi-Agent', 'Browser Subagent', 'IDE'],
    supported_languages: ['Rust', 'Python', 'TypeScript', 'Go'],
    task_categories: ['Full-Stack Engineering'],
    compatible_agents: ['gemini-2.5-pro', 'claude-opus-4-6', 'claude-3-5-sonnet'],
    quality_score: 96.0,
    avg_latency_ms: null,
    provenance: 'catalog',
  },
  {
    id: 'openai-codex',
    kind: 'agent',
    name: 'OpenAI Codex',
    provider: 'openai',
    version: 'CLI',
    description: 'OpenAI coding harness with Nasiko discovery, telemetry reporting, and model routing.',
    available: true,
    input_price_per_1m: null,
    output_price_per_1m: null,
    context_window: 128000,
    capabilities: ['Session Sync', 'Model Routing'],
    supported_languages: ['Python', 'TypeScript', 'Go'],
    task_categories: ['Coding'],
    compatible_agents: ['gpt-4o', 'gpt-4o-mini'],
    quality_score: 92.1,
    avg_latency_ms: null,
    provenance: 'catalog',
  },
  {
    id: 'google-ai-studio',
    kind: 'platform',
    name: 'Google AI Studio',
    provider: 'google',
    version: 'v1',
    description: 'Managed Gemini API & prototyping platform integrated via Nasiko Gemini provider.',
    available: true,
    input_price_per_1m: null,
    output_price_per_1m: null,
    context_window: 1000000,
    capabilities: ['API Hosting', 'Long Context'],
    supported_languages: ['Python', 'TypeScript', 'Go'],
    task_categories: ['Model Hosting'],
    compatible_agents: ['gemini-2.5-pro', 'gemini-2.5-flash'],
    quality_score: null,
    avg_latency_ms: null,
    provenance: 'catalog',
  },
]

let settingsState: SwitchSafeSettings = {
  monthly_budget_usd: 500,
  alerts_enabled: true,
  min_sample_size: 10,
  max_quality_drop_pct: 5.0,
  preferred_currency: 'USD',
}

let autopilotState: AutopilotPolicy = {
  enabled: true,
  simple_model: 'gemini-2.5-flash',
  complex_model: 'claude-3-5-sonnet',
  fallback_model: 'gpt-4o',
  max_cost_per_task_usd: 0.15,
  min_quality_score: 85,
}

let projectsState: ProjectMemory[] = []

const accountState: AccountProfile = {
  user_id: 'demo-user-01',
  email: 'chinmayi.satish235@gmail.com',
  phone_e164: null,
  email_verified: false,
  phone_verified: false,
  two_factor_enabled: false,
}

let sessionsState: SessionInfo[] = [
  {
    id: 'sess-001',
    device_label: 'Chrome / macOS',
    ip_address: '203.0.113.42',
    expires_at: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
    created_at: new Date().toISOString(),
  },
]

const battlesState: BattleRecord[] = [
  {
    id: 'sample-battle-1',
    title: 'Rust Async Queue Fix (Sample)',
    task_prompt: 'Fix race condition in async job queue heartbeat and add regression test.',
    language: 'Rust',
    task_category: 'Bug Fixing',
    models: ['claude-opus-4-6', 'claude-3-5-sonnet', 'gemini-2.5-pro'],
    results: [],
    safety_verdict: evaluateSwitchSafetyLocal({
      baseline_model: 'Claude Opus 4.6',
      candidate_model: 'Claude 3.5 Sonnet',
      baseline_resolved: 24,
      baseline_total: 25,
      baseline_cost_usd: 2.25,
      candidate_resolved: 24,
      candidate_total: 25,
      candidate_cost_usd: 1.35,
      min_sample_size: 10,
      max_quality_drop_pct: 5.0,
      expected_monthly_tasks: 1000,
    }),
    is_sample: true,
    created_at: new Date().toISOString(),
  },
]

const benchmarksState: CustomBenchmark[] = [
  {
    id: 'sample-bench-1',
    name: 'Core Rust Replay Suite (Sample)',
    description: 'Sample verification tasks for Rust services',
    language: 'Rust',
    task_category: 'Bug Fixing',
    tasks: [
      { id: 't1', title: 'Fix heartbeat race condition', language: 'Rust' },
      { id: 't2', title: 'Add Wilson CI calculation', language: 'Rust' },
    ],
    created_at: new Date().toISOString(),
  },
]

export function switchsafeHandlers(): HttpHandler[] {
  return [
    http.get('/api/switchsafe/catalog', () => HttpResponse.json({ data: SAMPLE_CATALOG })),
    http.get('/api/switchsafe/battles', () => HttpResponse.json({ data: battlesState })),
    http.post('/api/switchsafe/battles', async ({ request }) => {
      const body = (await request.json()) as {
        title: string
        task_prompt: string
        language: string
        task_category: string
        models: string[]
      }
      const id = `battle-${Date.now()}`
      battlesState.unshift({
        id,
        ...body,
        results: [],
        safety_verdict: null,
        is_sample: true,
        created_at: new Date().toISOString(),
      })
      return HttpResponse.json({ data: { id } }, { status: 201 })
    }),
    http.get('/api/switchsafe/benchmarks', () => HttpResponse.json({ data: benchmarksState })),
    http.post('/api/switchsafe/benchmarks', async ({ request }) => {
      const body = (await request.json()) as Omit<CustomBenchmark, 'id' | 'created_at'>
      const id = `bench-${Date.now()}`
      benchmarksState.unshift({ id, ...body, created_at: new Date().toISOString() })
      return HttpResponse.json({ data: { id } }, { status: 201 })
    }),
    http.get('/api/switchsafe/settings', () => HttpResponse.json({ data: settingsState })),
    http.put('/api/switchsafe/settings', async ({ request }) => {
      settingsState = (await request.json()) as SwitchSafeSettings
      return HttpResponse.json({ data: settingsState })
    }),
    http.post('/api/switchsafe/switch-safety', async ({ request }) => {
      const req = (await request.json()) as SwitchSafetyRequest
      return HttpResponse.json({ data: evaluateSwitchSafetyLocal(req) })
    }),
    http.post('/api/switchsafe/recommend', async ({ request }) => {
      const req = (await request.json()) as RecommendationRequest
      const models = SAMPLE_CATALOG.filter((c) => c.kind === 'model')
      const ranked = models.map((m) => {
        const estCost = (m.input_price_per_1m ?? 2) * 0.008 + (m.output_price_per_1m ?? 8) * 0.002
        return {
          category: req.task_type,
          model_id: m.id,
          name: m.name,
          provider: m.provider,
          score: m.quality_score ?? 88,
          estimated_cost_per_task_usd: Math.round(estCost * 10000) / 10000,
          compatible_agent: req.preferred_environment ?? m.compatible_agents[0] ?? 'OpenCode',
          rationale: `${m.name} (${m.provider}) supports ${req.language} with ${m.quality_score}% catalog score.`,
          provenance: m.provenance,
        }
      })
      return HttpResponse.json({
        data: {
          best_overall: ranked[0],
          best_budget: ranked[ranked.length - 1],
          best_high_performance: ranked[0],
          best_for_language: ranked[1] ?? ranked[0],
          best_for_task: ranked[1] ?? ranked[0],
          best_compatible_agent: ranked[0],
          ranked_candidates: ranked,
          provenance: 'estimated',
        },
      })
    }),

    // ── Phase 2 handlers ──────────────────────────────────────────────────

    // Autopilot policy
    http.get('/api/switchsafe/autopilot', () =>
      HttpResponse.json({ data: autopilotState }),
    ),
    http.put('/api/switchsafe/autopilot', async ({ request }) => {
      autopilotState = (await request.json()) as AutopilotPolicy
      return HttpResponse.json({ data: autopilotState })
    }),
    http.post('/api/switchsafe/autopilot/route', async ({ request }) => {
      const { task_prompt } = (await request.json()) as { task_prompt: string; language: string }
      const isComplex =
        task_prompt.length > 80 ||
        /architecture|refactor|design|race.condition/i.test(task_prompt)
      const decision: AutopilotDecision = {
        task_complexity: isComplex ? 'complex' : 'simple',
        selected_model: isComplex ? autopilotState.complex_model : autopilotState.simple_model,
        reason: isComplex
          ? 'Task exceeds complexity threshold — routed to high-reliability model.'
          : 'Short, targeted task — routed to economical model.',
        estimated_cost_usd: isComplex ? 0.12 : 0.03,
        within_budget_limit: true,
      }
      return HttpResponse.json({ data: decision })
    }),

    // Projects
    http.get('/api/switchsafe/projects', () =>
      HttpResponse.json({ data: projectsState }),
    ),
    http.post('/api/switchsafe/projects', async ({ request }) => {
      const body = (await request.json()) as Omit<ProjectMemory, 'id' | 'updated_at'>
      const id = `proj-${Date.now()}`
      projectsState.unshift({ id, ...body, updated_at: new Date().toISOString() })
      return HttpResponse.json({ data: { id } }, { status: 201 })
    }),
    http.delete('/api/switchsafe/projects/:id', ({ params }) => {
      const { id } = params as { id: string }
      projectsState = projectsState.filter((p) => p.id !== id)
      return HttpResponse.json({ data: { deleted: true } })
    }),

    // Privacy scan
    http.post('/api/switchsafe/privacy/scan', async ({ request }) => {
      const { content } = (await request.json()) as { content: string }
      const findings: string[] = []
      let redacted = content
      if (/sk-[A-Za-z0-9]{20,}/.test(content)) {
        findings.push('OpenAI API Key')
        redacted = redacted.replace(/sk-[A-Za-z0-9]{20,}/g, '***REDACTED_OPENAI_KEY***')
      }
      if (/ghp_[A-Za-z0-9]{36}/.test(content)) {
        findings.push('GitHub Token')
        redacted = redacted.replace(/ghp_[A-Za-z0-9]{36}/g, '***REDACTED_GITHUB_TOKEN***')
      }
      if (/AKIA[A-Z0-9]{16}/.test(content)) {
        findings.push('AWS Access Key')
        redacted = redacted.replace(/AKIA[A-Z0-9]{16}/g, '***REDACTED_AWS_KEY***')
      }
      if (/Bearer [A-Za-z0-9\-._~+/]+=*/.test(content)) {
        findings.push('Bearer JWT')
        redacted = redacted.replace(/Bearer [A-Za-z0-9\-._~+/]+=*/g, 'Bearer ***REDACTED_JWT***')
      }
      const result: PrivacyScanResult = {
        findings_count: findings.length,
        categories: findings,
        redacted_text: redacted,
      }
      return HttpResponse.json({ data: result })
    }),

    // Auth endpoints (unauthenticated mock — always succeeds)
    http.post('/api/switchsafe/auth/register', async () =>
      HttpResponse.json({ data: { registered: true } }, { status: 201 }),
    ),
    http.post('/api/switchsafe/auth/otp/send', async () =>
      HttpResponse.json({ data: { sent: true, expires_in_secs: 600 } }),
    ),
    http.post('/api/switchsafe/auth/otp/verify', async () => {
      accountState.email_verified = true
      return HttpResponse.json({ data: { verified: true } })
    }),
    http.get('/api/switchsafe/auth/me', () =>
      HttpResponse.json({ data: accountState }),
    ),
    http.get('/api/switchsafe/auth/sessions', () =>
      HttpResponse.json({ data: sessionsState }),
    ),
    http.post('/api/switchsafe/auth/logout-all', () => {
      sessionsState = []
      return HttpResponse.json({ data: { revoked_all: true } })
    }),
    http.delete('/api/switchsafe/auth/account', () =>
      HttpResponse.json({ data: { deleted: true } }),
    ),

    // Voice AI, Camera/Vision, Connectors, Leaderboard
    http.get('/api/switchsafe/voice/config', () =>
      HttpResponse.json({
        data: {
          elevenlabs_configured: false,
          agent_id_configured: false,
          browser_fallback_supported: true,
          active_provider: 'browser',
          voices: [{ id: 'browser-default', name: 'Browser Web Speech', provider: 'browser' }],
          message:
            'Demo/Static mode: ElevenLabs backend credentials are not connected. Using browser Web Speech fallback where supported.',
        },
      }),
    ),
    http.post('/api/switchsafe/assistant/chat', async ({ request }) => {
      const { message, current_page } = (await request.json()) as {
        message: string
        current_page?: string
      }
      const q = message.toLowerCase()
      let reply = `You are on ${current_page || '/switchsafe'}. SwitchSafe AI tracks verified pricing and Nasiko replay outcomes across Claude, GPT, and Gemini.`
      if (q.includes('rust')) {
        reply =
          'For Rust tasks, Claude Opus 4.6 (96.2%) and Claude 3.5 Sonnet (94.8%, $3/$15 per 1M) rank highest for multi-file edits and borrow-checker fixes.'
      } else if (q.includes('python')) {
        reply =
          'For Python workloads, Claude 3.5 Sonnet and GPT-4o lead in test pass rate, while Gemini 2.5 Flash ($0.30/$2.50 per 1M) gives the lowest cost per task.'
      } else if (q.includes('price') || q.includes('cost') || q.includes('saving')) {
        reply =
          'GPT-4o mini ($0.15/$0.60 per 1M) and Gemini 2.5 Flash ($0.30/$2.50 per 1M) offer the lowest cost. Use Battle Arena with >=10 tasks to verify SAFE_TO_SWITCH.'
      } else if (q.includes('switch') || q.includes('safe')) {
        reply =
          'SwitchSafe uses a 95% Wilson CI and 4 verdicts: SAFE_TO_SWITCH, REVIEW_REQUIRED, INSUFFICIENT_EVIDENCE, and DO_NOT_SWITCH.'
      }
      return HttpResponse.json({
        data: { reply, mode: 'grounded_catalog', provenance: 'catalog' },
      })
    }),
    http.post('/api/switchsafe/vision/analyze', async ({ request }) => {
      const { consent_granted } = (await request.json()) as { consent_granted?: boolean }
      if (!consent_granted) {
        return HttpResponse.json(
          { error: 'Consent is required before image analysis.', code: 'consent_required' },
          { status: 400 },
        )
      }
      return HttpResponse.json({
        data: {
          available: false,
          provider: 'none',
          analysis:
            'Vision analysis requires a live Nasiko backend with a configured vision provider (e.g., OPENAI_API_KEY). In static demo mode, image preview and capture work locally without remote inference.',
          provenance: 'catalog',
        },
      })
    }),
    http.get('/api/switchsafe/connectors', () =>
      HttpResponse.json({
        data: [
          { id: 'openai', name: 'OpenAI & Codex', kind: 'provider', connected: false, status: 'demo_only' },
          { id: 'anthropic', name: 'Anthropic & Claude Code', kind: 'provider', connected: false, status: 'demo_only' },
          { id: 'gemini', name: 'Google Gemini & AI Studio', kind: 'provider', connected: false, status: 'demo_only' },
          { id: 'opencode', name: 'OpenCode Replay Harness', kind: 'agent', connected: true, status: 'ready' },
          { id: 'antigravity', name: 'Google Antigravity', kind: 'agent', connected: true, status: 'catalog' },
          { id: 'github', name: 'GitHub Repository Sync', kind: 'source', connected: false, status: 'demo_only' },
        ],
      }),
    ),
    http.get('/api/switchsafe/leaderboard', () =>
      HttpResponse.json({
        data: SAMPLE_CATALOG.filter((c) => c.kind === 'model').map((m) => ({
          model_id: m.id,
          name: m.name,
          provider: m.provider,
          family: m.provider,
          quality_score: m.quality_score ?? 85,
          avg_latency_ms: m.avg_latency_ms ?? 1200,
          est_cost_per_task_usd:
            Math.round(
              (((m.input_price_per_1m ?? 2) * 0.008 + (m.output_price_per_1m ?? 8) * 0.002) *
                10000) /
                10000,
            ) / 10000,
          sample_size: 0,
          provenance: m.provenance,
          last_verified_at: '2026-11-28',
        })),
      }),
    ),
  ]
}
