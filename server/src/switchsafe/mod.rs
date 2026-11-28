//! `/api/switchsafe/*` — SwitchSafe AI model intelligence, recommendation engine,
//! switch-safety analysis, custom benchmarks, auth, autopilot router, project memory,
//! and privacy vault on top of Nasiko.

pub mod api;
pub mod auth;
pub mod catalog;
pub mod phase2;
pub mod safety;
pub mod types;
pub mod voice_vision;

use axum::{
    Router,
    routing::{delete, get, post},
};

use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/switchsafe/catalog", get(api::get_catalog))
        .route("/switchsafe/switch-safety", post(api::post_switch_safety))
        .route("/switchsafe/recommend", post(api::post_recommend))
        .route(
            "/switchsafe/battles",
            get(api::list_battles).post(api::create_battle),
        )
        .route(
            "/switchsafe/benchmarks",
            get(api::list_benchmarks).post(api::create_benchmark),
        )
        .route(
            "/switchsafe/settings",
            get(api::get_settings).put(api::put_settings),
        )
        // Phase 2: Autopilot Router, Project Memory, Privacy Vault
        .route(
            "/switchsafe/autopilot",
            get(phase2::get_autopilot).put(phase2::put_autopilot),
        )
        .route("/switchsafe/autopilot/route", post(phase2::route_task))
        .route(
            "/switchsafe/projects",
            get(phase2::list_projects).post(phase2::create_project),
        )
        .route("/switchsafe/projects/{id}", delete(phase2::delete_project))
        .route("/switchsafe/privacy/scan", post(phase2::scan_privacy))
        // Section 10: SwitchSafe Auth & Account Management
        .route("/switchsafe/auth/register", post(auth::register))
        .route("/switchsafe/auth/otp/send", post(auth::send_otp))
        .route("/switchsafe/auth/otp/verify", post(auth::verify_otp))
        .route("/switchsafe/auth/me", get(auth::me))
        .route("/switchsafe/auth/sessions", get(auth::list_sessions))
        .route("/switchsafe/auth/logout-all", post(auth::logout_all))
        .route("/switchsafe/auth/account", delete(auth::delete_account))
        // Voice AI, Camera/Vision, Connectors, Wallet, Leaderboard, Registry Validation
        .route(
            "/switchsafe/voice/config",
            get(voice_vision::get_voice_config),
        )
        .route(
            "/switchsafe/voice/token",
            post(voice_vision::post_voice_token),
        )
        .route(
            "/switchsafe/assistant/chat",
            post(voice_vision::post_assistant_chat),
        )
        .route(
            "/switchsafe/vision/analyze",
            post(voice_vision::post_vision_analyze),
        )
        .route("/switchsafe/connectors", get(voice_vision::get_connectors))
        .route("/switchsafe/wallet", get(voice_vision::get_wallet))
        .route(
            "/switchsafe/leaderboard",
            get(voice_vision::get_leaderboard),
        )
        .route(
            "/switchsafe/registry/validate",
            get(voice_vision::validate_registry),
        )
        // Voice AI, Camera/Vision, Connectors, Wallet, Leaderboard, Registry Validation
        .route(
            "/switchsafe/voice/config",
            get(voice_vision::get_voice_config),
        )
        .route(
            "/switchsafe/voice/token",
            post(voice_vision::post_voice_token),
        )
        .route(
            "/switchsafe/assistant/chat",
            post(voice_vision::post_assistant_chat),
        )
        .route(
            "/switchsafe/vision/analyze",
            post(voice_vision::post_vision_analyze),
        )
        .route("/switchsafe/connectors", get(voice_vision::get_connectors))
        .route("/switchsafe/wallet", get(voice_vision::get_wallet))
        .route(
            "/switchsafe/leaderboard",
            get(voice_vision::get_leaderboard),
        )
        .route(
            "/switchsafe/registry/validate",
            get(voice_vision::validate_registry),
        )
}
