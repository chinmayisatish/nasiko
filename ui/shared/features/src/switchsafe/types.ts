export type DataProvenance = 'measured' | 'estimated' | 'sample' | 'catalog'

export type SwitchVerdict =
  | 'SAFE_TO_SWITCH'
  | 'REVIEW_REQUIRED'
  | 'INSUFFICIENT_EVIDENCE'
  | 'DO_NOT_SWITCH'

export type CatalogKind = 'model' | 'agent' | 'platform'

export interface CatalogEntry {
  id: string
  kind: CatalogKind
  name: string
  provider: string
  family?: string
  version: string
  release_status?: string
  description: string
  available: boolean
  input_price_per_1m: number | null
  output_price_per_1m: number | null
  context_window: number | null
  supports_vision?: boolean
  supports_tools?: boolean
  capabilities: string[]
  supported_languages: string[]
  task_categories: string[]
  compatible_agents: string[]
  quality_score: number | null
  avg_latency_ms: number | null
  last_verified_at?: string
  provenance: DataProvenance
}

export interface VoiceConfigResponse {
  elevenlabs_configured: boolean
  agent_id_configured: boolean
  browser_fallback_supported: boolean
  active_provider: 'elevenlabs' | 'browser'
  voices: { id: string; name: string; provider: string }[]
  message: string
}

export interface VisionAnalyzeResponse {
  available: boolean
  provider: string
  analysis: string
  provenance: DataProvenance
}

export interface ConnectorStatus {
  id: string
  name: string
  kind: string
  connected: boolean
  status: string
}

export interface LeaderboardRow {
  model_id: string
  name: string
  provider: string
  family: string
  quality_score: number
  avg_latency_ms: number
  est_cost_per_task_usd: number
  sample_size: number
  provenance: DataProvenance
  last_verified_at: string
}

export interface SwitchSafetyRequest {
  baseline_model: string
  candidate_model: string
  baseline_resolved: number
  baseline_total: number
  baseline_cost_usd: number
  candidate_resolved: number
  candidate_total: number
  candidate_cost_usd: number
  min_sample_size: number
  max_quality_drop_pct: number
  expected_monthly_tasks: number
}

export interface SwitchSafetyResult {
  baseline_model: string
  candidate_model: string
  verdict: SwitchVerdict
  baseline_success_rate_pct: number
  candidate_success_rate_pct: number
  success_rate_delta_pct: number
  quality_delta_pct: number
  ci_95_low_pct: number
  ci_95_high_pct: number
  sample_size: number
  min_required_samples: number
  cost_savings_pct: number
  cost_per_successful_baseline_usd: number | null
  cost_per_successful_candidate_usd: number | null
  expected_monthly_savings_usd: number
  failure_risk: string
  explanation: string
  provenance: DataProvenance
}

export interface RecommendationRequest {
  task_description: string
  language: string
  task_type: string
  budget_tier: string
  priority: string
  preferred_environment?: string
}

export interface RecommendedOption {
  category: string
  model_id: string
  name: string
  provider: string
  score: number
  estimated_cost_per_task_usd: number | null
  compatible_agent: string
  rationale: string
  provenance: DataProvenance
}

export interface RecommendationResponse {
  best_overall: RecommendedOption
  best_budget: RecommendedOption
  best_high_performance: RecommendedOption
  best_for_language: RecommendedOption
  best_for_task: RecommendedOption
  best_compatible_agent: RecommendedOption
  ranked_candidates: RecommendedOption[]
  provenance: DataProvenance
}

export interface SwitchSafeSettings {
  monthly_budget_usd: number
  alerts_enabled: boolean
  min_sample_size: number
  max_quality_drop_pct: number
  preferred_currency: string
}

export interface BattleModelResult {
  model_id: string
  name: string
  provider: string
  resolved: number
  total: number
  quality_pct: number
  speed_secs: number
  cost_usd: number
  cost_per_success_usd: number | null
  tokens_in: number
  tokens_out: number
  retries: number
  reliability_pct: number
  provenance: DataProvenance
}

export interface BattleRecord {
  id: string
  title: string
  task_prompt: string
  language: string
  task_category: string
  models: string[]
  results: BattleModelResult[]
  safety_verdict: SwitchSafetyResult | null
  is_sample: boolean
  created_at: string
}

export interface CustomBenchmark {
  id: string
  name: string
  description: string
  language: string
  task_category: string
  tasks: { id: string; title: string; language: string }[]
  created_at: string
}

export interface AutopilotPolicy {
  enabled: boolean
  simple_model: string
  complex_model: string
  fallback_model: string
  max_cost_per_task_usd: number
  min_quality_score: number
}

export interface AutopilotDecision {
  task_complexity: string
  selected_model: string
  reason: string
  estimated_cost_usd: number
  within_budget_limit: boolean
}

export interface ProjectMemory {
  id: string
  name: string
  architecture_notes: string
  coding_preferences: string
  instructions: string
  updated_at: string
}

export interface PrivacyScanResult {
  findings_count: number
  categories: string[]
  redacted_text: string
}

export interface AccountProfile {
  user_id: string
  email: string | null
  phone_e164: string | null
  email_verified: boolean
  phone_verified: boolean
  two_factor_enabled: boolean
}

export interface SessionInfo {
  id: string
  device_label: string
  ip_address: string
  expires_at: string
  created_at: string
}
