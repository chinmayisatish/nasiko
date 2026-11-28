-- SwitchSafe AI tables: battle arena / comparison runs, custom benchmarks, and workspace settings.

CREATE TABLE switchsafe_battles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    task_prompt TEXT NOT NULL,
    language TEXT NOT NULL,
    task_category TEXT NOT NULL,
    models JSONB NOT NULL,
    results JSONB NOT NULL,
    safety_verdict JSONB,
    is_sample BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_battles_user ON switchsafe_battles (user_id, created_at DESC);

CREATE TABLE switchsafe_benchmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL,
    task_category TEXT NOT NULL,
    tasks JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_switchsafe_benchmarks_user ON switchsafe_benchmarks (user_id, created_at DESC);

CREATE TABLE switchsafe_settings (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    monthly_budget_usd DOUBLE PRECISION NOT NULL DEFAULT 500.0,
    alerts_enabled BOOLEAN NOT NULL DEFAULT true,
    min_sample_size INT NOT NULL DEFAULT 10 CHECK (min_sample_size >= 1),
    max_quality_drop_pct DOUBLE PRECISION NOT NULL DEFAULT 5.0 CHECK (max_quality_drop_pct >= 0.0),
    preferred_currency TEXT NOT NULL DEFAULT 'USD',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
