//! HTTP handlers for `/api/switchsafe/*`.

use axum::{
    Json,
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use serde_json::json;
use uuid::Uuid;

use super::catalog;
use super::safety;
use super::types::{
    BattleRecord, CatalogKind, CreateBattleRequest, CreateBenchmarkRequest, CustomBenchmark,
    DataProvenance, RecommendationRequest, RecommendationResponse, RecommendedOption,
    SwitchSafeSettings, SwitchSafetyRequest,
};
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

fn internal_err(context: &str, err: impl std::fmt::Display) -> Response {
    tracing::error!(%err, "{context}");
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        Json(json!({ "error": "internal error", "code": "internal_error" })),
    )
        .into_response()
}

/// `GET /api/switchsafe/catalog` — models, coding agents, and platforms.
pub async fn get_catalog(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let entries = catalog::build_catalog(&state.db, uid).await;
    data(entries)
}

/// `POST /api/switchsafe/switch-safety` — evaluate whether switching to a cheaper model is safe.
pub async fn post_switch_safety(Json(req): Json<SwitchSafetyRequest>) -> Response {
    let result = safety::evaluate_switch_safety(&req);
    data(result)
}

/// `POST /api/switchsafe/recommend` — AI Model Recommendation Engine.
pub async fn post_recommend(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<RecommendationRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let entries = catalog::build_catalog(&state.db, uid).await;
    let models: Vec<_> = entries
        .into_iter()
        .filter(|e| e.kind == CatalogKind::Model)
        .collect();

    let mut ranked: Vec<RecommendedOption> = models
        .iter()
        .map(|m| {
            let quality = m.quality_score.unwrap_or(80.0);
            let input_p = m.input_price_per_1m.unwrap_or(2.5);
            let output_p = m.output_price_per_1m.unwrap_or(10.0);
            let est_cost = (input_p * 0.008) + (output_p * 0.002);
            let lang_bonus = if m
                .supported_languages
                .iter()
                .any(|l| l.eq_ignore_ascii_case(&req.language))
            {
                4.0
            } else {
                0.0
            };
            let priority_score = match req.priority.to_lowercase().as_str() {
                "cost" => quality * 0.5 + (20.0 / (1.0 + est_cost * 25.0)) + lang_bonus,
                "speed" => {
                    let lat = m.avg_latency_ms.map_or(1500.0_f64, |v| v as f64);
                    quality * 0.6 + (30_000.0 / lat) + lang_bonus
                }
                _ => quality + lang_bonus - (est_cost * 5.0),
            };
            let agent = req
                .preferred_environment
                .clone()
                .filter(|env| {
                    m.compatible_agents
                        .iter()
                        .any(|a| a.eq_ignore_ascii_case(env))
                })
                .or_else(|| m.compatible_agents.first().cloned())
                .unwrap_or_else(|| "OpenCode".to_string());

            RecommendedOption {
                category: req.task_type.clone(),
                model_id: m.id.clone(),
                name: m.name.clone(),
                provider: m.provider.clone(),
                score: (priority_score * 10.0).round() / 10.0,
                estimated_cost_per_task_usd: Some((est_cost * 10_000.0).round() / 10_000.0),
                compatible_agent: agent,
                rationale: format!(
                    "{} ({}) supports {} with {:.1}% catalog quality score.",
                    m.name, m.provider, req.language, quality
                ),
                provenance: m.provenance,
            }
        })
        .collect();

    ranked.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    let best_overall = ranked.first().cloned().unwrap_or_else(fallback_option);
    let best_budget = ranked
        .iter()
        .min_by(|a, b| {
            a.estimated_cost_per_task_usd
                .unwrap_or(f64::MAX)
                .partial_cmp(&b.estimated_cost_per_task_usd.unwrap_or(f64::MAX))
                .unwrap_or(std::cmp::Ordering::Equal)
        })
        .cloned()
        .unwrap_or_else(|| best_overall.clone());
    let best_high_perf = ranked
        .iter()
        .find(|m| m.model_id.contains("opus") || m.model_id.contains("pro"))
        .cloned()
        .unwrap_or_else(|| best_overall.clone());

    data(RecommendationResponse {
        best_overall: best_overall.clone(),
        best_budget,
        best_high_performance: best_high_perf,
        best_for_language: best_overall.clone(),
        best_for_task: best_overall.clone(),
        best_compatible_agent: best_overall.clone(),
        ranked_candidates: ranked,
        provenance: DataProvenance::Estimated,
    })
}

fn fallback_option() -> RecommendedOption {
    RecommendedOption {
        category: "Coding".to_string(),
        model_id: "claude-3-5-sonnet".to_string(),
        name: "Claude 3.5 Sonnet".to_string(),
        provider: "anthropic".to_string(),
        score: 94.8,
        estimated_cost_per_task_usd: Some(0.054),
        compatible_agent: "Claude Code".to_string(),
        rationale: "Default balanced coding recommendation.".to_string(),
        provenance: DataProvenance::Catalog,
    }
}

/// `GET /api/switchsafe/battles` — list saved comparison & battle runs.
pub async fn list_battles(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let rows = sqlx::query_as::<
        _,
        (
            Uuid,
            String,
            String,
            String,
            String,
            serde_json::Value,
            serde_json::Value,
            Option<serde_json::Value>,
            bool,
            chrono::DateTime<chrono::Utc>,
        ),
    >(
        "SELECT id, title, task_prompt, language, task_category, models, results, \
         safety_verdict, is_sample, created_at \
         FROM switchsafe_battles WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    )
    .bind(uid)
    .fetch_all(&state.db)
    .await;

    match rows {
        Ok(list) => {
            let battles: Vec<BattleRecord> = list
                .into_iter()
                .map(|r| BattleRecord {
                    id: r.0,
                    title: r.1,
                    task_prompt: r.2,
                    language: r.3,
                    task_category: r.4,
                    models: r.5,
                    results: r.6,
                    safety_verdict: r.7,
                    is_sample: r.8,
                    created_at: r.9,
                })
                .collect();
            data(battles)
        }
        Err(e) => internal_err("list switchsafe battles", e),
    }
}

/// `POST /api/switchsafe/battles` — save a comparison / battle arena run.
pub async fn create_battle(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<CreateBattleRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    if req.title.trim().is_empty() || req.models.len() < 2 {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "title and at least 2 models are required", "code": "bad_request" })),
        )
            .into_response();
    }
    let models_json = json!(req.models);
    let results_json = json!([]);
    let row = sqlx::query_scalar::<_, Uuid>(
        "INSERT INTO switchsafe_battles \
         (user_id, title, task_prompt, language, task_category, models, results, is_sample) \
         VALUES ($1, $2, $3, $4, $5, $6, $7, false) RETURNING id",
    )
    .bind(uid)
    .bind(&req.title)
    .bind(&req.task_prompt)
    .bind(&req.language)
    .bind(&req.task_category)
    .bind(&models_json)
    .bind(&results_json)
    .fetch_one(&state.db)
    .await;

    match row {
        Ok(id) => (StatusCode::CREATED, data(json!({ "id": id }))).into_response(),
        Err(e) => internal_err("create switchsafe battle", e),
    }
}

/// `GET /api/switchsafe/benchmarks` — list custom benchmarks.
pub async fn list_benchmarks(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let rows = sqlx::query_as::<
        _,
        (
            Uuid,
            String,
            String,
            String,
            String,
            serde_json::Value,
            chrono::DateTime<chrono::Utc>,
        ),
    >(
        "SELECT id, name, description, language, task_category, tasks, created_at \
         FROM switchsafe_benchmarks WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    )
    .bind(uid)
    .fetch_all(&state.db)
    .await;

    match rows {
        Ok(list) => {
            let items: Vec<CustomBenchmark> = list
                .into_iter()
                .map(|r| CustomBenchmark {
                    id: r.0,
                    name: r.1,
                    description: r.2,
                    language: r.3,
                    task_category: r.4,
                    tasks: r.5,
                    created_at: r.6,
                })
                .collect();
            data(items)
        }
        Err(e) => internal_err("list switchsafe benchmarks", e),
    }
}

/// `POST /api/switchsafe/benchmarks` — create a custom benchmark suite.
pub async fn create_benchmark(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<CreateBenchmarkRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    if req.name.trim().is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "error": "benchmark name is required", "code": "bad_request" })),
        )
            .into_response();
    }
    let row = sqlx::query_scalar::<_, Uuid>(
        "INSERT INTO switchsafe_benchmarks \
         (user_id, name, description, language, task_category, tasks) \
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
    )
    .bind(uid)
    .bind(&req.name)
    .bind(&req.description)
    .bind(&req.language)
    .bind(&req.task_category)
    .bind(&req.tasks)
    .fetch_one(&state.db)
    .await;

    match row {
        Ok(id) => (StatusCode::CREATED, data(json!({ "id": id }))).into_response(),
        Err(e) => internal_err("create switchsafe benchmark", e),
    }
}

/// `GET /api/switchsafe/settings` — load user SwitchSafe preferences & budget limits.
pub async fn get_settings(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let row = sqlx::query_as::<_, (f64, bool, i32, f64, String)>(
        "SELECT monthly_budget_usd, alerts_enabled, min_sample_size, \
         max_quality_drop_pct, preferred_currency \
         FROM switchsafe_settings WHERE user_id = $1",
    )
    .bind(uid)
    .fetch_optional(&state.db)
    .await;

    match row {
        Ok(Some((budget, alerts, min_samples, max_drop, currency))) => data(SwitchSafeSettings {
            monthly_budget_usd: budget,
            alerts_enabled: alerts,
            min_sample_size: min_samples,
            max_quality_drop_pct: max_drop,
            preferred_currency: currency,
        }),
        Ok(None) => data(SwitchSafeSettings {
            monthly_budget_usd: 500.0,
            alerts_enabled: true,
            min_sample_size: 10,
            max_quality_drop_pct: 5.0,
            preferred_currency: "USD".to_string(),
        }),
        Err(e) => internal_err("get switchsafe settings", e),
    }
}

/// `PUT /api/switchsafe/settings` — save user SwitchSafe preferences & budget limits.
pub async fn put_settings(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<SwitchSafeSettings>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let res = sqlx::query(
        "INSERT INTO switchsafe_settings \
         (user_id, monthly_budget_usd, alerts_enabled, min_sample_size, max_quality_drop_pct, preferred_currency) \
         VALUES ($1, $2, $3, $4, $5, $6) \
         ON CONFLICT (user_id) DO UPDATE SET \
           monthly_budget_usd = EXCLUDED.monthly_budget_usd, \
           alerts_enabled = EXCLUDED.alerts_enabled, \
           min_sample_size = EXCLUDED.min_sample_size, \
           max_quality_drop_pct = EXCLUDED.max_quality_drop_pct, \
           preferred_currency = EXCLUDED.preferred_currency, \
           updated_at = now()",
    )
    .bind(uid)
    .bind(req.monthly_budget_usd)
    .bind(req.alerts_enabled)
    .bind(req.min_sample_size.max(1))
    .bind(req.max_quality_drop_pct.max(0.0))
    .bind(&req.preferred_currency)
    .execute(&state.db)
    .await;

    match res {
        Ok(_) => data(req),
        Err(e) => internal_err("put switchsafe settings", e),
    }
}
