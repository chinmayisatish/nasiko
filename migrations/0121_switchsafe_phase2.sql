-- Phase 2 & Section 10: SwitchSafe AI Auth, Autopilot Router, Project Memory, and Privacy Vault.

CREATE TABLE switchsafe_auth_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email TEXT UNIQUE,
    phone_e164 TEXT UNIQUE,
    password_hash TEXT,
    email_verified BOOLEAN NOT NULL DEFAULT false,
    phone_verified BOOLEAN NOT NULL DEFAULT false,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (email IS NOT NULL OR phone_e164 IS NOT NULL)
);
CREATE INDEX idx_switchsafe_auth_user ON switchsafe_auth_accounts (user_id);

CREATE TABLE switchsafe_auth_otps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK (purpose IN ('login', 'verify', 'reset')),
    attempts INT NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_otp_target ON switchsafe_auth_otps (target, created_at DESC);

CREATE TABLE switchsafe_user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_label TEXT NOT NULL DEFAULT 'Web Browser',
    ip_address TEXT NOT NULL DEFAULT 'unknown',
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_sessions_user ON switchsafe_user_sessions (user_id, created_at DESC);

CREATE TABLE switchsafe_autopilot_rules (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT true,
    simple_model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
    complex_model TEXT NOT NULL DEFAULT 'claude-3-5-sonnet',
    fallback_model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
    max_cost_per_task_usd DOUBLE PRECISION NOT NULL DEFAULT 0.15 CHECK (max_cost_per_task_usd >= 0.0),
    min_quality_score DOUBLE PRECISION NOT NULL DEFAULT 85.0 CHECK (min_quality_score BETWEEN 0.0 AND 100.0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE switchsafe_routing_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_complexity TEXT NOT NULL,
    selected_model TEXT NOT NULL,
    reason TEXT NOT NULL,
    estimated_cost_usd DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_routing_logs_user ON switchsafe_routing_logs (user_id, created_at DESC);

CREATE TABLE switchsafe_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    architecture_notes TEXT NOT NULL DEFAULT '',
    coding_preferences TEXT NOT NULL DEFAULT '',
    instructions TEXT NOT NULL DEFAULT '',
    linked_eval_ids JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_projects_user ON switchsafe_projects (user_id, updated_at DESC);

CREATE TABLE switchsafe_privacy_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    findings_count INT NOT NULL,
    categories JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_privacy_logs_user ON switchsafe_privacy_logs (user_id, created_at DESC);
