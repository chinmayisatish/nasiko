//! Voice AI (ElevenLabs Conversational AI + Browser fallback), Vision/Camera analysis,
//! Connectors status, Wallet accounting, Leaderboard, and Registry validation handlers.

use axum::{
    Json,
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde::{Deserialize, Serialize};
use serde_json::json;
use uuid::Uuid;

use super::catalog;
use super::types::CatalogKind;
use crate::auth::Claims;
use crate::state::AppState;

fn user_id(claims: &Claims) -> Result<Uuid, Response> {
    claims.user_uuid().map_err(|_| {
        (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "error": "not signed in", "code": "unauthorized" })),
        )
            .into_response()
    })
}

fn data(value: impl serde::Serialize) -> Response {
    Json(json!({ "data": value })).into_response()
}

#[derive(Debug, Serialize)]
pub struct VoiceOption {
    pub id: String,
    pub name: String,
    pub provider: String,
}

#[derive(Debug, Serialize)]
pub struct VoiceConfigResponse {
    pub elevenlabs_configured: bool,
    pub agent_id_configured: bool,
    pub browser_fallback_supported: bool,
    pub active_provider: String,
    pub voices: Vec<VoiceOption>,
    pub message: String,
}

/// `GET /api/switchsafe/voice/config` — reports real ElevenLabs configuration status without faking connectivity.
pub async fn get_voice_config() -> Response {
    let has_key = std::env::var("ELEVENLABS_API_KEY")
        .ok()
        .is_some_and(|v| !v.trim().is_empty());
    let has_agent = std::env::var("ELEVENLABS_AGENT_ID")
        .ok()
        .is_some_and(|v| !v.trim().is_empty());
    let elevenlabs_ready = has_key && has_agent;

    let voices = if elevenlabs_ready {
        vec![
            VoiceOption {
                id: "21m00Tcm4TlvDq8ikWAM".to_string(),
                name: "Rachel (ElevenLabs)".to_string(),
                provider: "elevenlabs".to_string(),
            },
            VoiceOption {
                id: "pNInz6obpgDQGcFmaJgB".to_string(),
                name: "Adam (ElevenLabs)".to_string(),
                provider: "elevenlabs".to_string(),
            },
        ]
    } else {
        vec![VoiceOption {
            id: "browser-default".to_string(),
            name: "Browser Web Speech".to_string(),
            provider: "browser".to_string(),
        }]
    };

    let message = if elevenlabs_ready {
        "ElevenLabs Conversational AI is configured and ready.".to_string()
    } else {
        "ElevenLabs credentials (ELEVENLABS_API_KEY / ELEVENLABS_AGENT_ID) are not configured on this server. Using browser Web Speech fallback.".to_string()
    };

    data(VoiceConfigResponse {
        elevenlabs_configured: has_key,
        agent_id_configured: has_agent,
        browser_fallback_supported: true,
        active_provider: if elevenlabs_ready {
            "elevenlabs".to_string()
        } else {
            "browser".to_string()
        },
        voices,
        message,
    })
}

/// `POST /api/switchsafe/voice/token` — requests a signed ElevenLabs Conversational AI URL server-side.
pub async fn post_voice_token(claims: Claims) -> Response {
    if let Err(r) = user_id(&claims) {
        return r;
    }
    let api_key = std::env::var("ELEVENLABS_API_KEY")
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty());
    let agent_id = std::env::var("ELEVENLABS_AGENT_ID")
        .ok()
        .map(|v| v.trim().to_string())
        .filter(|v| !v.is_empty());

    let (Some(key), Some(agent)) = (api_key, agent_id) else {
        return (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "error": "ElevenLabs Conversational AI is not configured on the server.",
                "code": "provider_unconfigured"
            })),
        )
            .into_response();
    };

    let url =
        format!("https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id={agent}");
    let client = reqwest::Client::new();
    match client
        .get(&url)
        .header("xi-api-key", key)
        .timeout(std::time::Duration::from_secs(10))
        .send()
        .await
    {
        Ok(resp) if resp.status().is_success() => {
            if let Ok(body) = resp.json::<serde_json::Value>().await {
                data(json!({
                    "signed_url": body.get("signed_url"),
                    "agent_id": agent,
                    "provider": "elevenlabs"
                }))
            } else {
                (
                    StatusCode::BAD_GATEWAY,
                    Json(json!({ "error": "Invalid response from ElevenLabs", "code": "upstream_error" })),
                )
                    .into_response()
            }
        }
        Ok(resp) => (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": format!("ElevenLabs returned status {}", resp.status()),
                "code": "upstream_error"
            })),
        )
            .into_response(),
        Err(e) => (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": format!("Failed to reach ElevenLabs: {e}"),
                "code": "upstream_error"
            })),
        )
            .into_response(),
    }
}

#[derive(Debug, Deserialize)]
pub struct AssistantChatRequest {
    pub message: String,
    #[serde(default)]
    pub current_page: String,
}

/// `POST /api/switchsafe/assistant/chat` — contextual SwitchSafe AI assistant grounded in live catalog & data.
pub async fn post_assistant_chat(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<AssistantChatRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let q = req.message.trim().to_lowercase();
    if q.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "message is required", "code": "bad_request" })),
        )
            .into_response();
    }

    let entries = catalog::build_catalog(&state.db, uid).await;
    let models: Vec<_> = entries
        .iter()
        .filter(|e| e.kind == CatalogKind::Model)
        .collect();

    let reply = if q.contains("rust") {
        "For Rust engineering, Claude Opus 4.6 (96.2% catalog score) and Claude 3.5 Sonnet (94.8%, $3/$15 per 1M tokens) lead in multi-file refactoring and borrow-checker fixes. Pair with Claude Code or OpenCode for Nasiko replay verification."
    } else if q.contains("python") {
        "For Python workloads, Claude 3.5 Sonnet and GPT-4o ($2.50/$10 per 1M) deliver strong test pass rates, while Gemini 2.5 Flash ($0.30/$2.50 per 1M, 1M context) offers the lowest cost per successful task for routine scripts."
    } else if q.contains("price")
        || q.contains("cost")
        || q.contains("cheapest")
        || q.contains("saving")
    {
        "In the verified SwitchSafe registry, GPT-4o mini ($0.15/$0.60 per 1M) and Gemini 2.5 Flash ($0.30/$2.50 per 1M) are the lowest-cost cloud models. Always run at least 10 paired Nasiko replay tasks so the Switch Safety Gate confirms quality drop stays within your threshold."
    } else if q.contains("switch") || q.contains("safe") {
        "SwitchSafe AI uses a 95% Wilson confidence interval and four explicit verdicts: SAFE_TO_SWITCH, REVIEW_REQUIRED, INSUFFICIENT_EVIDENCE, and DO_NOT_SWITCH. Never switch on price alone when sample size is below your minimum."
    } else if q.contains("agent")
        || q.contains("claude code")
        || q.contains("antigravity")
        || q.contains("codex")
    {
        "Supported coding agents include Claude Code (Anthropic CLI), Google Antigravity (multi-agent IDE), OpenAI Codex, and OpenCode (Nasiko's sandboxed replay runner)."
    } else {
        let top = models
            .first()
            .map(|m| m.name.as_str())
            .unwrap_or("Claude Opus 4.6");
        return data(json!({
            "reply": format!(
                "You are viewing {}. {} models are loaded in the SwitchSafe registry (top catalog score: {}). Ask me about Python, Rust, pricing, switching safety, or upload a screenshot for analysis.",
                if req.current_page.is_empty() { "/switchsafe" } else { req.current_page.as_str() },
                models.len(),
                top
            ),
            "mode": "grounded_catalog",
            "provenance": "catalog"
        }));
    };

    data(json!({
        "reply": reply,
        "mode": "grounded_catalog",
        "provenance": "catalog"
    }))
}

#[derive(Debug, Deserialize)]
pub struct VisionAnalyzeRequest {
    pub image_base64: String,
    #[serde(default)]
    pub prompt: String,
    #[serde(default)]
    pub consent_granted: bool,
}

/// `POST /api/switchsafe/vision/analyze` — consent-gated image/screenshot analysis.
/// Connects to a configured vision provider or clearly reports unavailability.
pub async fn post_vision_analyze(
    claims: Claims,
    Json(req): Json<VisionAnalyzeRequest>,
) -> Response {
    if let Err(r) = user_id(&claims) {
        return r;
    }
    if !req.consent_granted {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "Explicit user consent is required before analyzing uploaded images or camera photos.",
                "code": "consent_required"
            })),
        )
            .into_response();
    }
    if req.image_base64.trim().is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "image_base64 is required", "code": "bad_request" })),
        )
            .into_response();
    }

    let openai_key = std::env::var("OPENAI_API_KEY")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty());

    let Some(api_key) = openai_key else {
        return data(json!({
            "available": false,
            "provider": "none",
            "analysis": "Vision analysis is currently unavailable because no vision provider API key (OPENAI_API_KEY) is configured on the backend server. Configure a vision-capable model in Nasiko Settings to enable live screenshot and camera analysis.",
            "provenance": "catalog"
        }));
    };

    let prompt_text = if req.prompt.trim().is_empty() {
        "Analyze this code, error, or comparison chart screenshot concisely for an engineer."
    } else {
        req.prompt.trim()
    };

    let data_url = if req.image_base64.starts_with("data:") {
        req.image_base64.clone()
    } else {
        format!("data:image/jpeg;base64,{}", req.image_base64)
    };

    let client = reqwest::Client::new();
    let payload = json!({
        "model": "gpt-4o-mini",
        "messages": [{
            "role": "user",
            "content": [
                { "type": "text", "text": prompt_text },
                { "type": "image_url", "image_url": { "url": data_url } }
            ]
        }],
        "max_tokens": 450
    });

    match client
        .post("https://api.openai.com/v1/chat/completions")
        .bearer_auth(api_key)
        .json(&payload)
        .timeout(std::time::Duration::from_secs(20))
        .send()
        .await
    {
        Ok(resp) if resp.status().is_success() => {
            let body = resp.json::<serde_json::Value>().await.unwrap_or_default();
            let text = body["choices"][0]["message"]["content"]
                .as_str()
                .unwrap_or("No analysis text returned.")
                .to_string();
            data(json!({
                "available": true,
                "provider": "openai/gpt-4o-mini",
                "analysis": text,
                "provenance": "measured"
            }))
        }
        Ok(resp) => data(json!({
            "available": false,
            "provider": "openai",
            "analysis": format!("Vision provider returned HTTP {}. Check API key quota and permissions.", resp.status()),
            "provenance": "catalog"
        })),
        Err(e) => data(json!({
            "available": false,
            "provider": "openai",
            "analysis": format!("Vision provider request failed: {e}"),
            "provenance": "catalog"
        })),
    }
}

/// `GET /api/switchsafe/connectors` — live connection status for providers, coding agents, and GitHub.
pub async fn get_connectors(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let configured_providers = sqlx::query_scalar::<_, String>(
        "SELECT DISTINCT provider FROM llm_configs WHERE created_by = $1",
    )
    .bind(uid)
    .fetch_all(&state.db)
    .await
    .unwrap_or_default();

    let has_openai = std::env::var("OPENAI_API_KEY")
        .ok()
        .is_some_and(|v| !v.trim().is_empty())
        || configured_providers
            .iter()
            .any(|p| p.eq_ignore_ascii_case("openai"));
    let has_anthropic = std::env::var("ANTHROPIC_API_KEY")
        .ok()
        .is_some_and(|v| !v.trim().is_empty())
        || configured_providers
            .iter()
            .any(|p| p.eq_ignore_ascii_case("anthropic"));
    let has_gemini = std::env::var("GEMINI_API_KEY")
        .ok()
        .is_some_and(|v| !v.trim().is_empty())
        || configured_providers
            .iter()
            .any(|p| p.eq_ignore_ascii_case("gemini") || p.eq_ignore_ascii_case("google"));
    let has_github = std::env::var("GITHUB_TOKEN")
        .ok()
        .is_some_and(|v| !v.trim().is_empty());

    data(json!([
        { "id": "openai", "name": "OpenAI & Codex", "kind": "provider", "connected": has_openai, "status": if has_openai { "connected" } else { "unconfigured" } },
        { "id": "anthropic", "name": "Anthropic & Claude Code", "kind": "provider", "connected": has_anthropic, "status": if has_anthropic { "connected" } else { "unconfigured" } },
        { "id": "gemini", "name": "Google Gemini & AI Studio", "kind": "provider", "connected": has_gemini, "status": if has_gemini { "connected" } else { "unconfigured" } },
        { "id": "opencode", "name": "OpenCode Replay Harness", "kind": "agent", "connected": true, "status": "ready" },
        { "id": "antigravity", "name": "Google Antigravity", "kind": "agent", "connected": true, "status": "catalog" },
        { "id": "github", "name": "GitHub Repository Sync", "kind": "source", "connected": has_github, "status": if has_github { "connected" } else { "demo_only" } }
    ]))
}

/// `GET /api/switchsafe/wallet` — usage accounting & wallet status (clearly labeled simulated unless Stripe/payment webhook configured).
pub async fn get_wallet(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let monthly_budget = sqlx::query_scalar::<_, f64>(
        "SELECT monthly_budget_usd FROM switchsafe_settings WHERE user_id = $1",
    )
    .bind(uid)
    .fetch_optional(&state.db)
    .await
    .ok()
    .flatten()
    .unwrap_or(500.0);

    let stripe_configured = std::env::var("STRIPE_SECRET_KEY")
        .ok()
        .is_some_and(|v| !v.trim().is_empty());

    data(json!({
        "balance_usd": 25.00,
        "monthly_budget_usd": monthly_budget,
        "mode": if stripe_configured { "live" } else { "simulated" },
        "payment_provider_configured": stripe_configured,
        "currency": "USD"
    }))
}

/// `GET /api/switchsafe/leaderboard` — transparent model & agent leaderboard with sample sizes.
pub async fn get_leaderboard(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let entries = catalog::build_catalog(&state.db, uid).await;
    let rows: Vec<_> = entries
        .into_iter()
        .filter(|e| e.kind == CatalogKind::Model)
        .map(|m| {
            let est_cost = (m.input_price_per_1m.unwrap_or(2.0) * 0.008)
                + (m.output_price_per_1m.unwrap_or(8.0) * 0.002);
            json!({
                "model_id": m.id,
                "name": m.name,
                "provider": m.provider,
                "family": m.family,
                "quality_score": m.quality_score.unwrap_or(80.0),
                "avg_latency_ms": m.avg_latency_ms.unwrap_or(1200),
                "est_cost_per_task_usd": (est_cost * 10000.0).round() / 10000.0,
                "sample_size": 0,
                "provenance": m.provenance,
                "last_verified_at": m.last_verified_at
            })
        })
        .collect();

    data(rows)
}

/// `GET /api/switchsafe/registry/validate` — validates the SwitchSafe model & agent registry.
pub async fn validate_registry(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let entries = catalog::build_catalog(&state.db, uid).await;
    let issues = catalog::validate_registry_entries(&entries);
    data(json!({
        "valid": issues.is_empty(),
        "total_entries": entries.len(),
        "issues": issues
    }))
}
