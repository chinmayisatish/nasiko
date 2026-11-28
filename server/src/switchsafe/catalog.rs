//! Model, coding-agent, and platform catalog for SwitchSafe AI.
//! Reads live pricing and configured models from Nasiko's Postgres tables and
//! pairs them with verified provider/agent compatibility metadata.

use sqlx::PgPool;
use uuid::Uuid;

use super::types::{CatalogEntry, CatalogKind, DataProvenance};

/// Returns the combined catalog of AI models, coding agents, and platforms.
/// Live `model_pricing` and `llm_configs` rows augment the verified baseline entries.
pub async fn build_catalog(db: &PgPool, user_id: Uuid) -> Vec<CatalogEntry> {
    let mut entries = verified_catalog_entries();

    if let Ok(rows) = sqlx::query_as::<_, (String, String, f64, f64)>(
        "SELECT provider, model, input_price_per_1m::float8, output_price_per_1m::float8 \
         FROM model_pricing \
         ORDER BY provider, model \
         LIMIT 50",
    )
    .fetch_all(db)
    .await
    {
        for (provider, model, input_p, output_p) in rows {
            if let Some(existing) = entries
                .iter_mut()
                .find(|e| e.kind == CatalogKind::Model && e.id.eq_ignore_ascii_case(&model))
            {
                existing.input_price_per_1m = Some(input_p);
                existing.output_price_per_1m = Some(output_p);
                existing.provenance = DataProvenance::Measured;
            } else {
                entries.push(CatalogEntry {
                    id: model.clone(),
                    kind: CatalogKind::Model,
                    name: model,
                    provider,
                    family: "Nasiko PriceBook".to_string(),
                    version: "latest".to_string(),
                    release_status: "ga".to_string(),
                    description: "Synced from Nasiko model_pricing book.".to_string(),
                    available: true,
                    input_price_per_1m: Some(input_p),
                    output_price_per_1m: Some(output_p),
                    context_window: None,
                    supports_vision: false,
                    supports_tools: true,
                    capabilities: vec!["Code".to_string(), "Text".to_string()],
                    supported_languages: vec![
                        "Python".to_string(),
                        "TypeScript".to_string(),
                        "Rust".to_string(),
                        "Go".to_string(),
                    ],
                    task_categories: vec!["Coding".to_string(), "Debugging".to_string()],
                    compatible_agents: vec!["OpenCode".to_string(), "Nasiko Router".to_string()],
                    quality_score: None,
                    avg_latency_ms: None,
                    last_verified_at: "2026-11-28".to_string(),
                    provenance: DataProvenance::Catalog,
                });
            }
        }
    }

    // Mark user's configured LLM configs as available.
    if let Ok(configs) = sqlx::query_scalar::<_, Option<String>>(
        "SELECT COALESCE(pinned_model, model) FROM llm_configs WHERE created_by = $1",
    )
    .bind(user_id)
    .fetch_all(db)
    .await
    {
        for model_name in configs.into_iter().flatten() {
            for entry in &mut entries {
                if entry.id.eq_ignore_ascii_case(&model_name) {
                    entry.available = true;
                }
            }
        }
    }

    entries
}

/// Verified baseline catalog of models, coding agents, and platforms.
/// Prices match `pricing/src/book.rs` `StaticPriceBook`.
pub fn verified_catalog_entries() -> Vec<CatalogEntry> {
    vec![
        CatalogEntry {
            id: "claude-opus-4-6".to_string(),
            kind: CatalogKind::Model,
            name: "Claude Opus 4.6".to_string(),
            provider: "anthropic".to_string(),
            family: "Claude 4".to_string(),
            version: "4.6".to_string(),
            release_status: "ga".to_string(),
            description: "Flagship reasoning and complex multi-file software engineering model."
                .to_string(),
            available: true,
            input_price_per_1m: Some(5.00),
            output_price_per_1m: Some(25.00),
            context_window: Some(200_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec![
                "Code".to_string(),
                "Reasoning".to_string(),
                "Tool Use".to_string(),
            ],
            supported_languages: vec![
                "Rust".to_string(),
                "Python".to_string(),
                "TypeScript".to_string(),
                "Go".to_string(),
                "JavaScript".to_string(),
            ],
            task_categories: vec![
                "Architecture".to_string(),
                "Bug Fixing".to_string(),
                "Refactoring".to_string(),
            ],
            compatible_agents: vec![
                "Claude Code".to_string(),
                "Google Antigravity".to_string(),
                "OpenCode".to_string(),
            ],
            quality_score: Some(96.2),
            avg_latency_ms: Some(1800),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "claude-3-5-sonnet".to_string(),
            kind: CatalogKind::Model,
            name: "Claude 3.5 Sonnet".to_string(),
            provider: "anthropic".to_string(),
            family: "Claude 3.5".to_string(),
            version: "3.5".to_string(),
            release_status: "ga".to_string(),
            description: "Balanced coding performance and cost for daily engineering workflows."
                .to_string(),
            available: true,
            input_price_per_1m: Some(3.00),
            output_price_per_1m: Some(15.00),
            context_window: Some(200_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Code".to_string(), "Tool Use".to_string(), "Vision".to_string()],
            supported_languages: vec![
                "Python".to_string(),
                "TypeScript".to_string(),
                "Rust".to_string(),
                "Go".to_string(),
                "JavaScript".to_string(),
            ],
            task_categories: vec![
                "Bug Fixing".to_string(),
                "Feature Implementation".to_string(),
                "Testing".to_string(),
            ],
            compatible_agents: vec![
                "Claude Code".to_string(),
                "Google Antigravity".to_string(),
                "OpenCode".to_string(),
            ],
            quality_score: Some(94.8),
            avg_latency_ms: Some(1350),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "claude-haiku-4-5".to_string(),
            kind: CatalogKind::Model,
            name: "Claude Haiku 4.5".to_string(),
            provider: "anthropic".to_string(),
            family: "Claude 4".to_string(),
            version: "4.5".to_string(),
            release_status: "ga".to_string(),
            description: "High-speed, low-cost model ideal for targeted fixes and unit tests."
                .to_string(),
            available: true,
            input_price_per_1m: Some(1.00),
            output_price_per_1m: Some(5.00),
            context_window: Some(200_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Code".to_string(), "Fast".to_string()],
            supported_languages: vec![
                "Python".to_string(),
                "TypeScript".to_string(),
                "JavaScript".to_string(),
                "Rust".to_string(),
            ],
            task_categories: vec!["Unit Tests".to_string(), "Small Fixes".to_string()],
            compatible_agents: vec!["Claude Code".to_string(), "OpenCode".to_string()],
            quality_score: Some(88.4),
            avg_latency_ms: Some(720),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "gpt-4o".to_string(),
            kind: CatalogKind::Model,
            name: "GPT-4o".to_string(),
            provider: "openai".to_string(),
            family: "GPT-4o".to_string(),
            version: "4o".to_string(),
            release_status: "ga".to_string(),
            description: "Versatile multimodal and coding model with strong tool calling."
                .to_string(),
            available: true,
            input_price_per_1m: Some(2.50),
            output_price_per_1m: Some(10.00),
            context_window: Some(128_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Code".to_string(), "Vision".to_string(), "Tool Use".to_string()],
            supported_languages: vec![
                "Python".to_string(),
                "TypeScript".to_string(),
                "JavaScript".to_string(),
                "Go".to_string(),
                "Rust".to_string(),
            ],
            task_categories: vec![
                "Feature Implementation".to_string(),
                "Debugging".to_string(),
            ],
            compatible_agents: vec![
                "OpenAI Codex".to_string(),
                "OpenCode".to_string(),
                "Google Antigravity".to_string(),
            ],
            quality_score: Some(93.9),
            avg_latency_ms: Some(1200),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "gpt-4o-mini".to_string(),
            kind: CatalogKind::Model,
            name: "GPT-4o mini".to_string(),
            provider: "openai".to_string(),
            family: "GPT-4o".to_string(),
            version: "4o-mini".to_string(),
            release_status: "ga".to_string(),
            description: "Ultra-low-cost OpenAI model for routine edits and classification."
                .to_string(),
            available: true,
            input_price_per_1m: Some(0.15),
            output_price_per_1m: Some(0.60),
            context_window: Some(128_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Code".to_string(), "Fast".to_string()],
            supported_languages: vec![
                "Python".to_string(),
                "JavaScript".to_string(),
                "TypeScript".to_string(),
            ],
            task_categories: vec!["Small Fixes".to_string(), "Documentation".to_string()],
            compatible_agents: vec!["OpenAI Codex".to_string(), "OpenCode".to_string()],
            quality_score: Some(84.2),
            avg_latency_ms: Some(640),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "gemini-2.5-pro".to_string(),
            kind: CatalogKind::Model,
            name: "Gemini 2.5 Pro".to_string(),
            provider: "gemini".to_string(),
            family: "Gemini 2.5".to_string(),
            version: "2.5".to_string(),
            release_status: "ga".to_string(),
            description: "Long-context reasoning model for repository-wide analysis and coding."
                .to_string(),
            available: true,
            input_price_per_1m: Some(1.25),
            output_price_per_1m: Some(10.00),
            context_window: Some(1_000_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec![
                "Code".to_string(),
                "Long Context".to_string(),
                "Multimodal".to_string(),
            ],
            supported_languages: vec![
                "Python".to_string(),
                "TypeScript".to_string(),
                "Go".to_string(),
                "Rust".to_string(),
                "JavaScript".to_string(),
            ],
            task_categories: vec![
                "Architecture".to_string(),
                "Code Review".to_string(),
                "Bug Fixing".to_string(),
            ],
            compatible_agents: vec![
                "Google Antigravity".to_string(),
                "Google AI Studio".to_string(),
                "OpenCode".to_string(),
            ],
            quality_score: Some(95.1),
            avg_latency_ms: Some(1500),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "gemini-2.5-flash".to_string(),
            kind: CatalogKind::Model,
            name: "Gemini 2.5 Flash".to_string(),
            provider: "gemini".to_string(),
            family: "Gemini 2.5".to_string(),
            version: "2.5".to_string(),
            release_status: "ga".to_string(),
            description: "Fast, cost-effective 1M-context model for high-volume coding tasks."
                .to_string(),
            available: true,
            input_price_per_1m: Some(0.30),
            output_price_per_1m: Some(2.50),
            context_window: Some(1_000_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec![
                "Code".to_string(),
                "Long Context".to_string(),
                "Fast".to_string(),
            ],
            supported_languages: vec![
                "Python".to_string(),
                "TypeScript".to_string(),
                "JavaScript".to_string(),
                "Go".to_string(),
            ],
            task_categories: vec!["Feature Implementation".to_string(), "Testing".to_string()],
            compatible_agents: vec![
                "Google Antigravity".to_string(),
                "Google AI Studio".to_string(),
                "OpenCode".to_string(),
            ],
            quality_score: Some(90.5),
            avg_latency_ms: Some(690),
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        // Coding Agents
        CatalogEntry {
            id: "claude-code".to_string(),
            kind: CatalogKind::Agent,
            name: "Claude Code".to_string(),
            provider: "anthropic".to_string(),
            family: "Coding Agent".to_string(),
            version: "CLI".to_string(),
            release_status: "ga".to_string(),
            description: "Terminal-native autonomous coding agent with full Nasiko session sync and replay eval support.".to_string(),
            available: true,
            input_price_per_1m: None,
            output_price_per_1m: None,
            context_window: Some(200_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Session Sync".to_string(), "Replay Evals".to_string(), "Model Routing".to_string()],
            supported_languages: vec!["Rust".to_string(), "Python".to_string(), "TypeScript".to_string(), "Go".to_string()],
            task_categories: vec!["End-to-End Coding".to_string()],
            compatible_agents: vec!["claude-opus-4-6".to_string(), "claude-3-5-sonnet".to_string(), "claude-haiku-4-5".to_string()],
            quality_score: Some(95.4),
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "google-antigravity".to_string(),
            kind: CatalogKind::Agent,
            name: "Google Antigravity".to_string(),
            provider: "google".to_string(),
            family: "Agentic IDE".to_string(),
            version: "2.0".to_string(),
            release_status: "ga".to_string(),
            description: "Agentic IDE and multi-agent coding environment supporting Gemini and Claude models.".to_string(),
            available: true,
            input_price_per_1m: None,
            output_price_per_1m: None,
            context_window: Some(1_000_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Multi-Agent".to_string(), "Browser Subagent".to_string(), "IDE".to_string()],
            supported_languages: vec!["Rust".to_string(), "Python".to_string(), "TypeScript".to_string(), "Go".to_string()],
            task_categories: vec!["Full-Stack Engineering".to_string()],
            compatible_agents: vec!["gemini-2.5-pro".to_string(), "claude-opus-4-6".to_string(), "claude-3-5-sonnet".to_string()],
            quality_score: Some(96.0),
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "openai-codex".to_string(),
            kind: CatalogKind::Agent,
            name: "OpenAI Codex".to_string(),
            provider: "openai".to_string(),
            family: "Coding Agent".to_string(),
            version: "CLI".to_string(),
            release_status: "ga".to_string(),
            description: "OpenAI coding harness with Nasiko discovery, telemetry reporting, and model routing.".to_string(),
            available: true,
            input_price_per_1m: None,
            output_price_per_1m: None,
            context_window: Some(128_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["Session Sync".to_string(), "Model Routing".to_string()],
            supported_languages: vec!["Python".to_string(), "TypeScript".to_string(), "Go".to_string()],
            task_categories: vec!["Coding".to_string()],
            compatible_agents: vec!["gpt-4o".to_string(), "gpt-4o-mini".to_string()],
            quality_score: Some(92.1),
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "opencode".to_string(),
            kind: CatalogKind::Agent,
            name: "OpenCode".to_string(),
            provider: "opencode".to_string(),
            family: "Coding Agent".to_string(),
            version: "OSS".to_string(),
            release_status: "ga".to_string(),
            description: "Open-source coding harness used by Nasiko's sandboxed replay evaluation runner.".to_string(),
            available: true,
            input_price_per_1m: None,
            output_price_per_1m: None,
            context_window: None,
            supports_vision: false,
            supports_tools: true,
            capabilities: vec!["Replay Runner".to_string(), "Provider Agnostic".to_string()],
            supported_languages: vec!["Rust".to_string(), "Python".to_string(), "TypeScript".to_string(), "Go".to_string()],
            task_categories: vec!["Replay Evaluation".to_string()],
            compatible_agents: vec!["Any Nasiko LLM Config".to_string()],
            quality_score: Some(93.0),
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        // Platforms
        CatalogEntry {
            id: "google-ai-studio".to_string(),
            kind: CatalogKind::Platform,
            name: "Google AI Studio".to_string(),
            provider: "google".to_string(),
            family: "Developer Platform".to_string(),
            version: "v1".to_string(),
            release_status: "ga".to_string(),
            description: "Managed Gemini API & prototyping platform integrated via Nasiko's Gemini provider.".to_string(),
            available: true,
            input_price_per_1m: None,
            output_price_per_1m: None,
            context_window: Some(1_000_000),
            supports_vision: true,
            supports_tools: true,
            capabilities: vec!["API Hosting".to_string(), "Long Context".to_string()],
            supported_languages: vec!["Python".to_string(), "TypeScript".to_string(), "Go".to_string()],
            task_categories: vec!["Model Hosting".to_string()],
            compatible_agents: vec!["gemini-2.5-pro".to_string(), "gemini-2.5-flash".to_string()],
            quality_score: None,
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
        CatalogEntry {
            id: "ollama-local".to_string(),
            kind: CatalogKind::Platform,
            name: "Ollama / vLLM Local".to_string(),
            provider: "local".to_string(),
            family: "Local Inference".to_string(),
            version: "OpenAI-compat".to_string(),
            release_status: "ga".to_string(),
            description: "Self-hosted local inference endpoints connected via Nasiko custom providers.".to_string(),
            available: true,
            input_price_per_1m: Some(0.0),
            output_price_per_1m: Some(0.0),
            context_window: Some(32_768),
            supports_vision: false,
            supports_tools: true,
            capabilities: vec!["Zero Token Cost".to_string(), "Private Inference".to_string()],
            supported_languages: vec!["Python".to_string(), "Rust".to_string(), "TypeScript".to_string()],
            task_categories: vec!["Local Evaluation".to_string()],
            compatible_agents: vec!["OpenCode".to_string(), "Nasiko Custom Provider".to_string()],
            quality_score: None,
            avg_latency_ms: None,
            last_verified_at: "2026-11-28".to_string(),
            provenance: DataProvenance::Catalog,
        },
    ]
}

/// Validates registry entries for non-empty IDs, non-negative prices, and verification dates.
pub fn validate_registry_entries(entries: &[CatalogEntry]) -> Vec<String> {
    let mut issues = Vec::new();
    for entry in entries {
        if entry.id.trim().is_empty() || entry.name.trim().is_empty() {
            issues.push(format!("Entry missing id or name: {:?}", entry.id));
        }
        if let Some(p) = entry.input_price_per_1m
            && p < 0.0
        {
            issues.push(format!("Negative input price on {}", entry.id));
        }
        if let Some(p) = entry.output_price_per_1m
            && p < 0.0
        {
            issues.push(format!("Negative output price on {}", entry.id));
        }
        if entry.last_verified_at.trim().is_empty() {
            issues.push(format!("Missing last_verified_at on {}", entry.id));
        }
    }
    issues
}
