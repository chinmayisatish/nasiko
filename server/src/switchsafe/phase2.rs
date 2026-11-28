//! Phase 2 SwitchSafe AI handlers: Autopilot Model Router, Personal Project Memory,
//! Personal AI Privacy Vault (secret detection & redaction), and Provider Monitor.

use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response},
};
use chrono::Utc;
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::json;
use uuid::Uuid;

use crate::auth::Claims;
use crate::state::AppState;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AutopilotPolicy {
    pub enabled: bool,
    pub simple_model: String,
    pub complex_model: String,
    pub fallback_model: String,
    pub max_cost_per_task_usd: f64,
    pub min_quality_score: f64,
}

#[derive(Debug, Deserialize)]
pub struct AutopilotRouteRequest {
    pub task_prompt: String,
    pub language: String,
}

#[derive(Debug, Serialize)]
pub struct AutopilotDecision {
    pub task_complexity: String,
    pub selected_model: String,
    pub reason: String,
    pub estimated_cost_usd: f64,
    pub within_budget_limit: bool,
}

#[derive(Debug, Serialize)]
pub struct ProjectMemory {
    pub id: Uuid,
    pub name: String,
    pub architecture_notes: String,
    pub coding_preferences: String,
    pub instructions: String,
    pub updated_at: chrono::DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct CreateProjectRequest {
    pub name: String,
    #[serde(default)]
    pub architecture_notes: String,
    #[serde(default)]
    pub coding_preferences: String,
    #[serde(default)]
    pub instructions: String,
}

#[derive(Debug, Deserialize)]
pub struct PrivacyScanRequest {
    pub content: String,
}

#[derive(Debug, Serialize)]
pub struct PrivacyScanResult {
    pub findings_count: usize,
    pub categories: Vec<String>,
    pub redacted_text: String,
}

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

/// Scans text for common API keys, tokens, and secrets, returning redacted text and categories.
pub fn redact_secrets(input: &str) -> PrivacyScanResult {
    let rules: [(&str, &str); 4] = [
        ("openai_or_stripe_key", r"sk-[A-Za-z0-9_-]{12,}"),
        ("github_token", r"gh[pousr]_[A-Za-z0-9]{16,}"),
        ("aws_access_key", r"AKIA[0-9A-Z]{16}"),
        (
            "bearer_jwt",
            r"Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+",
        ),
    ];

    let mut redacted = input.to_string();
    let mut categories = Vec::new();
    let mut findings_count = 0usize;

    for (label, pattern) in rules {
        if let Ok(re) = Regex::new(pattern) {
            let matches = re.find_iter(&redacted).count();
            if matches > 0 {
                findings_count += matches;
                categories.push(label.to_string());
                redacted = re
                    .replace_all(&redacted, format!("[REDACTED:{label}]").as_str())
                    .to_string();
            }
        }
    }

    PrivacyScanResult {
        findings_count,
        categories,
        redacted_text: redacted,
    }
}

/// `GET /api/switchsafe/autopilot` — load Autopilot Router policy.
pub async fn get_autopilot(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let row = sqlx::query_as::<_, (bool, String, String, String, f64, f64)>(
        "SELECT enabled, simple_model, complex_model, fallback_model, \
         max_cost_per_task_usd, min_quality_score \
         FROM switchsafe_autopilot_rules WHERE user_id = $1",
    )
    .bind(uid)
    .fetch_optional(&state.db)
    .await;

    match row {
        Ok(Some(r)) => data(AutopilotPolicy {
            enabled: r.0,
            simple_model: r.1,
            complex_model: r.2,
            fallback_model: r.3,
            max_cost_per_task_usd: r.4,
            min_quality_score: r.5,
        }),
        _ => data(AutopilotPolicy {
            enabled: true,
            simple_model: "gemini-2.5-flash".to_string(),
            complex_model: "claude-3-5-sonnet".to_string(),
            fallback_model: "gpt-4o-mini".to_string(),
            max_cost_per_task_usd: 0.15,
            min_quality_score: 85.0,
        }),
    }
}

/// `PUT /api/switchsafe/autopilot` — save Autopilot Router policy.
pub async fn put_autopilot(
    State(state): State<AppState>,
    claims: Claims,
    Json(policy): Json<AutopilotPolicy>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let _ = sqlx::query(
        "INSERT INTO switchsafe_autopilot_rules \
         (user_id, enabled, simple_model, complex_model, fallback_model, max_cost_per_task_usd, min_quality_score) \
         VALUES ($1, $2, $3, $4, $5, $6, $7) \
         ON CONFLICT (user_id) DO UPDATE SET \
           enabled = EXCLUDED.enabled, \
           simple_model = EXCLUDED.simple_model, \
           complex_model = EXCLUDED.complex_model, \
           fallback_model = EXCLUDED.fallback_model, \
           max_cost_per_task_usd = EXCLUDED.max_cost_per_task_usd, \
           min_quality_score = EXCLUDED.min_quality_score, \
           updated_at = now()",
    )
    .bind(uid)
    .bind(policy.enabled)
    .bind(&policy.simple_model)
    .bind(&policy.complex_model)
    .bind(&policy.fallback_model)
    .bind(policy.max_cost_per_task_usd.max(0.0))
    .bind(policy.min_quality_score.clamp(0.0, 100.0))
    .execute(&state.db)
    .await;

    data(policy)
}

/// `POST /api/switchsafe/autopilot/route` — evaluate & log a routing decision using saved policy.
pub async fn route_task(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<AutopilotRouteRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let policy = sqlx::query_as::<_, (bool, String, String, String, f64, f64)>(
        "SELECT enabled, simple_model, complex_model, fallback_model, \
         max_cost_per_task_usd, min_quality_score \
         FROM switchsafe_autopilot_rules WHERE user_id = $1",
    )
    .bind(uid)
    .fetch_optional(&state.db)
    .await
    .ok()
    .flatten()
    .map(|r| AutopilotPolicy {
        enabled: r.0,
        simple_model: r.1,
        complex_model: r.2,
        fallback_model: r.3,
        max_cost_per_task_usd: r.4,
        min_quality_score: r.5,
    })
    .unwrap_or(AutopilotPolicy {
        enabled: true,
        simple_model: "gemini-2.5-flash".to_string(),
        complex_model: "claude-3-5-sonnet".to_string(),
        fallback_model: "gpt-4o-mini".to_string(),
        max_cost_per_task_usd: 0.15,
        min_quality_score: 85.0,
    });

    let prompt_lower = req.task_prompt.to_lowercase();
    let is_complex = prompt_lower.contains("architecture")
        || prompt_lower.contains("race")
        || prompt_lower.contains("migration")
        || req.task_prompt.len() > 160;

    let (complexity, candidate, est_cost, reason) = if !policy.enabled {
        (
            "manual".to_string(),
            policy.fallback_model.clone(),
            0.015,
            format!(
                "Autopilot is disabled; using fallback model {}.",
                policy.fallback_model
            ),
        )
    } else if is_complex {
        (
            "complex".to_string(),
            policy.complex_model.clone(),
            0.054,
            format!(
                "Complex {} task routed to high-reliability balanced model.",
                req.language
            ),
        )
    } else {
        (
            "simple".to_string(),
            policy.simple_model.clone(),
            0.007,
            format!(
                "Routine {} task routed to economical fast model.",
                req.language
            ),
        )
    };

    let within_budget = est_cost <= policy.max_cost_per_task_usd;
    let selected = if within_budget {
        candidate
    } else {
        policy.fallback_model
    };

    let _ = sqlx::query(
        "INSERT INTO switchsafe_routing_logs (user_id, task_complexity, selected_model, reason, estimated_cost_usd) \
         VALUES ($1, $2, $3, $4, $5)",
    )
    .bind(uid)
    .bind(&complexity)
    .bind(&selected)
    .bind(&reason)
    .bind(est_cost)
    .execute(&state.db)
    .await;

    data(AutopilotDecision {
        task_complexity: complexity,
        selected_model: selected,
        reason,
        estimated_cost_usd: est_cost,
        within_budget_limit: within_budget,
    })
}

/// `GET /api/switchsafe/projects` — list caller's Personal Project Memory entries.
pub async fn list_projects(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let rows = sqlx::query_as::<_, (Uuid, String, String, String, String, chrono::DateTime<Utc>)>(
        "SELECT id, name, architecture_notes, coding_preferences, instructions, updated_at \
         FROM switchsafe_projects WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 50",
    )
    .bind(uid)
    .fetch_all(&state.db)
    .await
    .unwrap_or_default();

    let items: Vec<ProjectMemory> = rows
        .into_iter()
        .map(|r| ProjectMemory {
            id: r.0,
            name: r.1,
            architecture_notes: r.2,
            coding_preferences: r.3,
            instructions: r.4,
            updated_at: r.5,
        })
        .collect();

    data(items)
}

/// `POST /api/switchsafe/projects` — create a Personal Project Memory workspace.
pub async fn create_project(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<CreateProjectRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    if req.name.trim().is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "project name is required", "code": "bad_request" })),
        )
            .into_response();
    }

    let id = sqlx::query_scalar::<_, Uuid>(
        "INSERT INTO switchsafe_projects (user_id, name, architecture_notes, coding_preferences, instructions) \
         VALUES ($1, $2, $3, $4, $5) RETURNING id",
    )
    .bind(uid)
    .bind(&req.name)
    .bind(&req.architecture_notes)
    .bind(&req.coding_preferences)
    .bind(&req.instructions)
    .fetch_one(&state.db)
    .await;

    match id {
        Ok(pid) => (StatusCode::CREATED, data(json!({ "id": pid }))).into_response(),
        Err(e) => {
            tracing::error!(%e, "create switchsafe project failed");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "error": "failed to create project", "code": "internal_error" })),
            )
                .into_response()
        }
    }
}

/// `DELETE /api/switchsafe/projects/{id}` — delete caller's project memory entry.
pub async fn delete_project(
    State(state): State<AppState>,
    claims: Claims,
    Path(id): Path<Uuid>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let _ = sqlx::query("DELETE FROM switchsafe_projects WHERE id = $1 AND user_id = $2")
        .bind(id)
        .bind(uid)
        .execute(&state.db)
        .await;
    data(json!({ "deleted": true }))
}

/// `POST /api/switchsafe/privacy/scan` — detect & redact secrets in text, logging only counts.
pub async fn scan_privacy(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<PrivacyScanRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let result = redact_secrets(&req.content);
    let _ = sqlx::query(
        "INSERT INTO switchsafe_privacy_logs (user_id, findings_count, categories) VALUES ($1, $2, $3)",
    )
    .bind(uid)
    .bind(result.findings_count as i32)
    .bind(json!(result.categories))
    .execute(&state.db)
    .await;

    data(result)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redacts_api_keys_and_tokens() {
        let res = redact_secrets("OPENAI=sk-test1234567890abcdef and ghp_1234567890abcdef1234");
        assert_eq!(res.findings_count, 2);
        assert!(!res.redacted_text.contains("sk-test1234567890abcdef"));
        assert!(!res.redacted_text.contains("ghp_1234567890abcdef1234"));
    }
}
