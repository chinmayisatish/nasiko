//! Core data types for SwitchSafe AI: provenance labels, catalog entries,
//! switch-safety analysis, recommendations, and intelligence reports.

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Provenance of any metric, price, or recommendation shown to the user.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataProvenance {
    /// Directly measured from Nasiko replay evals or router `trace_usage`.
    Measured,
    /// Calculated from Nasiko's pricing book and historical token averages.
    Estimated,
    /// Clearly labelled illustrative sample dataset when no live runs exist yet.
    Sample,
    /// Verified provider/model metadata from catalog or configuration.
    Catalog,
}

/// Switch Safety verdict returned by the Switch Safety Engine.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SwitchVerdict {
    SafeToSwitch,
    ReviewRequired,
    InsufficientEvidence,
    DoNotSwitch,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CatalogKind {
    Model,
    Agent,
    Platform,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CatalogEntry {
    pub id: String,
    pub kind: CatalogKind,
    pub name: String,
    pub provider: String,
    pub family: String,
    pub version: String,
    pub release_status: String,
    pub description: String,
    pub available: bool,
    pub input_price_per_1m: Option<f64>,
    pub output_price_per_1m: Option<f64>,
    pub context_window: Option<u32>,
    pub supports_vision: bool,
    pub supports_tools: bool,
    pub capabilities: Vec<String>,
    pub supported_languages: Vec<String>,
    pub task_categories: Vec<String>,
    pub compatible_agents: Vec<String>,
    pub quality_score: Option<f64>,
    pub avg_latency_ms: Option<u64>,
    pub last_verified_at: String,
    pub provenance: DataProvenance,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SwitchSafetyRequest {
    pub baseline_model: String,
    pub candidate_model: String,
    pub baseline_resolved: u32,
    pub baseline_total: u32,
    pub baseline_cost_usd: f64,
    pub candidate_resolved: u32,
    pub candidate_total: u32,
    pub candidate_cost_usd: f64,
    #[serde(default = "default_min_samples")]
    pub min_sample_size: u32,
    #[serde(default = "default_max_quality_drop")]
    pub max_quality_drop_pct: f64,
    #[serde(default = "default_monthly_tasks")]
    pub expected_monthly_tasks: u32,
}

fn default_min_samples() -> u32 {
    10
}

fn default_max_quality_drop() -> f64 {
    5.0
}

fn default_monthly_tasks() -> u32 {
    1000
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SwitchSafetyResult {
    pub baseline_model: String,
    pub candidate_model: String,
    pub verdict: SwitchVerdict,
    pub baseline_success_rate_pct: f64,
    pub candidate_success_rate_pct: f64,
    pub success_rate_delta_pct: f64,
    pub quality_delta_pct: f64,
    pub ci_95_low_pct: f64,
    pub ci_95_high_pct: f64,
    pub sample_size: u32,
    pub min_required_samples: u32,
    pub cost_savings_pct: f64,
    pub cost_per_successful_baseline_usd: Option<f64>,
    pub cost_per_successful_candidate_usd: Option<f64>,
    pub expected_monthly_savings_usd: f64,
    pub failure_risk: String,
    pub explanation: String,
    pub provenance: DataProvenance,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RecommendationRequest {
    pub task_description: String,
    pub language: String,
    pub task_type: String,
    pub budget_tier: String,
    pub priority: String,
    #[serde(default)]
    pub preferred_environment: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct RecommendedOption {
    pub category: String,
    pub model_id: String,
    pub name: String,
    pub provider: String,
    pub score: f64,
    pub estimated_cost_per_task_usd: Option<f64>,
    pub compatible_agent: String,
    pub rationale: String,
    pub provenance: DataProvenance,
}

#[derive(Debug, Clone, Serialize)]
pub struct RecommendationResponse {
    pub best_overall: RecommendedOption,
    pub best_budget: RecommendedOption,
    pub best_high_performance: RecommendedOption,
    pub best_for_language: RecommendedOption,
    pub best_for_task: RecommendedOption,
    pub best_compatible_agent: RecommendedOption,
    pub ranked_candidates: Vec<RecommendedOption>,
    pub provenance: DataProvenance,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SwitchSafeSettings {
    pub monthly_budget_usd: f64,
    pub alerts_enabled: bool,
    pub min_sample_size: i32,
    pub max_quality_drop_pct: f64,
    pub preferred_currency: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BattleRecord {
    pub id: Uuid,
    pub title: String,
    pub task_prompt: String,
    pub language: String,
    pub task_category: String,
    pub models: serde_json::Value,
    pub results: serde_json::Value,
    pub safety_verdict: Option<serde_json::Value>,
    pub is_sample: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateBattleRequest {
    pub title: String,
    pub task_prompt: String,
    pub language: String,
    pub task_category: String,
    pub models: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CustomBenchmark {
    pub id: Uuid,
    pub name: String,
    pub description: String,
    pub language: String,
    pub task_category: String,
    pub tasks: serde_json::Value,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CreateBenchmarkRequest {
    pub name: String,
    #[serde(default)]
    pub description: String,
    pub language: String,
    pub task_category: String,
    pub tasks: serde_json::Value,
}
