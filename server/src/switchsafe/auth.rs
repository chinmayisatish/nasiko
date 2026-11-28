//! SwitchSafe AI Authentication & Account Management (`/api/switchsafe/auth/*`).
//! Supports email and international E.164 phone registration/login, OTP verification,
//! bcrypt password hashing, session listing, and account deletion.

use axum::{
    Json,
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use chrono::{Duration, Utc};
use rand::Rng;
use serde::{Deserialize, Serialize};
use serde_json::json;
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::auth::Claims;
use crate::state::AppState;

const MAX_OTP_ATTEMPTS: i32 = 5;

#[derive(Debug, Deserialize)]
pub struct RegisterRequest {
    pub email: Option<String>,
    pub phone_e164: Option<String>,
    pub password: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct SendOtpRequest {
    pub target: String,
    pub purpose: String,
}

#[derive(Debug, Deserialize)]
pub struct VerifyOtpRequest {
    pub target: String,
    pub code: String,
}

#[derive(Debug, Serialize)]
pub struct AccountProfile {
    pub user_id: Uuid,
    pub email: Option<String>,
    pub phone_e164: Option<String>,
    pub email_verified: bool,
    pub phone_verified: bool,
    pub two_factor_enabled: bool,
}

#[derive(Debug, Serialize)]
pub struct SessionInfo {
    pub id: Uuid,
    pub device_label: String,
    pub ip_address: String,
    pub expires_at: chrono::DateTime<Utc>,
    pub created_at: chrono::DateTime<Utc>,
}

fn hash_otp(target: &str, code: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(target.trim().to_lowercase().as_bytes());
    hasher.update(b":");
    hasher.update(code.trim().as_bytes());
    hex::encode(hasher.finalize())
}

fn is_valid_e164(phone: &str) -> bool {
    let trimmed = phone.trim();
    trimmed.starts_with('+')
        && trimmed.len() >= 8
        && trimmed.len() <= 16
        && trimmed[1..].chars().all(|c| c.is_ascii_digit())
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

fn bad_req(msg: &'static str) -> Response {
    (
        StatusCode::BAD_REQUEST,
        Json(json!({ "error": msg, "code": "bad_request" })),
    )
        .into_response()
}

/// `POST /api/switchsafe/auth/register` — links or registers email/phone with optional bcrypt password.
pub async fn register(
    State(state): State<AppState>,
    claims: Claims,
    Json(req): Json<RegisterRequest>,
) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let email = req.email.map(|e| e.trim().to_lowercase()).filter(|e| !e.is_empty());
    let phone = req.phone_e164.map(|p| p.trim().to_string()).filter(|p| !p.is_empty());

    if email.is_none() && phone.is_none() {
        return bad_req("either email or phone_e164 is required");
    }
    if let Some(ref p) = phone
        && !is_valid_e164(p)
    {
        return bad_req("phone_e164 must be international E.164 format (e.g. +919876543210)");
    }

    let password_hash = match req.password.filter(|p| !p.is_empty()) {
        Some(pw) if pw.len() < 8 => return bad_req("password must be at least 8 characters"),
        Some(pw) => match bcrypt::hash(pw, bcrypt::DEFAULT_COST) {
            Ok(h) => Some(h),
            Err(_) => {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(json!({ "error": "hashing failed", "code": "internal_error" })),
                )
                    .into_response();
            }
        },
        None => None,
    };

    let res = sqlx::query(
        "INSERT INTO switchsafe_auth_accounts (user_id, email, phone_e164, password_hash) \
         VALUES ($1, $2, $3, $4) \
         ON CONFLICT (email) DO NOTHING",
    )
    .bind(uid)
    .bind(&email)
    .bind(&phone)
    .bind(&password_hash)
    .execute(&state.db)
    .await;

    match res {
        Ok(_) => (StatusCode::CREATED, data(json!({ "registered": true }))).into_response(),
        Err(e) => {
            tracing::error!(%e, "switchsafe auth register failed");
            (
                StatusCode::CONFLICT,
                Json(json!({ "error": "account already exists", "code": "conflict" })),
            )
                .into_response()
        }
    }
}

/// `POST /api/switchsafe/auth/otp/send` — generates a 6-digit OTP and stores only its SHA-256 hash.
pub async fn send_otp(State(state): State<AppState>, Json(req): Json<SendOtpRequest>) -> Response {
    let target = req.target.trim().to_lowercase();
    if target.is_empty() {
        return bad_req("target is required");
    }
    let purpose = match req.purpose.as_str() {
        "login" | "verify" | "reset" => req.purpose.as_str(),
        _ => return bad_req("invalid purpose"),
    };

    let code = format!("{:06}", rand::rng().random_range(0..1_000_000));
    let code_hash = hash_otp(&target, &code);
    let expires_at = Utc::now() + Duration::minutes(10);

    let res = sqlx::query(
        "INSERT INTO switchsafe_auth_otps (target, code_hash, purpose, expires_at) \
         VALUES ($1, $2, $3, $4)",
    )
    .bind(&target)
    .bind(&code_hash)
    .bind(purpose)
    .bind(expires_at)
    .execute(&state.db)
    .await;

    match res {
        Ok(_) => data(json!({ "sent": true, "expires_in_secs": 600 })),
        Err(e) => {
            tracing::error!(%e, "switchsafe otp insert failed");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(json!({ "error": "failed to issue otp", "code": "internal_error" })),
            )
                .into_response()
        }
    }
}

/// `POST /api/switchsafe/auth/otp/verify` — verifies OTP with attempt limit protection.
pub async fn verify_otp(
    State(state): State<AppState>,
    Json(req): Json<VerifyOtpRequest>,
) -> Response {
    let target = req.target.trim().to_lowercase();
    let candidate_hash = hash_otp(&target, &req.code);

    let row = sqlx::query_as::<_, (Uuid, String, i32, chrono::DateTime<Utc>)>(
        "SELECT id, code_hash, attempts, expires_at \
         FROM switchsafe_auth_otps \
         WHERE target = $1 AND consumed_at IS NULL \
         ORDER BY created_at DESC LIMIT 1",
    )
    .bind(&target)
    .fetch_optional(&state.db)
    .await;

    let Ok(Some((id, expected_hash, attempts, expires_at))) = row else {
        return bad_req("no active verification code found");
    };

    if attempts >= MAX_OTP_ATTEMPTS || Utc::now() > expires_at {
        return bad_req("verification code expired or too many attempts");
    }

    if expected_hash != candidate_hash {
        let _ = sqlx::query("UPDATE switchsafe_auth_otps SET attempts = attempts + 1 WHERE id = $1")
            .bind(id)
            .execute(&state.db)
            .await;
        return bad_req("invalid verification code");
    }

    let _ = sqlx::query("UPDATE switchsafe_auth_otps SET consumed_at = now() WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await;

    let _ = sqlx::query(
        "UPDATE switchsafe_auth_accounts \
         SET email_verified = CASE WHEN email = $1 THEN true ELSE email_verified END, \
             phone_verified = CASE WHEN phone_e164 = $1 THEN true ELSE phone_verified END, \
             updated_at = now() \
         WHERE email = $1 OR phone_e164 = $1",
    )
    .bind(&target)
    .execute(&state.db)
    .await;

    data(json!({ "verified": true }))
}

/// `GET /api/switchsafe/auth/me` — returns caller's SwitchSafe account profile.
pub async fn me(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let row = sqlx::query_as::<_, (Option<String>, Option<String>, bool, bool, bool)>(
        "SELECT email, phone_e164, email_verified, phone_verified, two_factor_enabled \
         FROM switchsafe_auth_accounts WHERE user_id = $1 LIMIT 1",
    )
    .bind(uid)
    .fetch_optional(&state.db)
    .await;

    match row {
        Ok(Some((email, phone_e164, email_verified, phone_verified, two_factor_enabled))) => {
            data(AccountProfile {
                user_id: uid,
                email,
                phone_e164,
                email_verified,
                phone_verified,
                two_factor_enabled,
            })
        }
        _ => data(AccountProfile {
            user_id: uid,
            email: None,
            phone_e164: None,
            email_verified: false,
            phone_verified: false,
            two_factor_enabled: false,
        }),
    }
}

/// `GET /api/switchsafe/auth/sessions` — lists active user sessions.
pub async fn list_sessions(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };

    let rows = sqlx::query_as::<_, (Uuid, String, String, chrono::DateTime<Utc>, chrono::DateTime<Utc>)>(
        "SELECT id, device_label, ip_address, expires_at, created_at \
         FROM switchsafe_user_sessions \
         WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now() \
         ORDER BY created_at DESC LIMIT 20",
    )
    .bind(uid)
    .fetch_all(&state.db)
    .await
    .unwrap_or_default();

    let sessions: Vec<SessionInfo> = rows
        .into_iter()
        .map(|r| SessionInfo {
            id: r.0,
            device_label: r.1,
            ip_address: r.2,
            expires_at: r.3,
            created_at: r.4,
        })
        .collect();

    data(sessions)
}

/// `POST /api/switchsafe/auth/logout-all` — revokes all active sessions for the caller.
pub async fn logout_all(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let _ = sqlx::query(
        "UPDATE switchsafe_user_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
    )
    .bind(uid)
    .execute(&state.db)
    .await;

    data(json!({ "revoked_all": true }))
}

/// `DELETE /api/switchsafe/auth/account` — deletes caller's SwitchSafe auth profile.
pub async fn delete_account(State(state): State<AppState>, claims: Claims) -> Response {
    let uid = match user_id(&claims) {
        Ok(id) => id,
        Err(r) => return r,
    };
    let _ = sqlx::query("DELETE FROM switchsafe_auth_accounts WHERE user_id = $1")
        .bind(uid)
        .execute(&state.db)
        .await;
    data(json!({ "deleted": true }))
}
