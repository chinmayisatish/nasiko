//! `/api/switchsafe/*` — SwitchSafe AI model intelligence, recommendation engine,
//! switch-safety analysis, and custom benchmark management on top of Nasiko.

pub mod api;
pub mod catalog;
pub mod safety;
pub mod types;

use axum::{
    Router,
    routing::{get, post},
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
}
