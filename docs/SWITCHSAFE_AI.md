# SwitchSafe AI — Evidence-Based Model & Coding-Agent Intelligence

Built on top of the **Nasiko OpenRuntime** evaluation, LLM routing, and token-attribution infrastructure.

> **Central question:** *"Which AI model or coding agent is best for my actual work, and is a cheaper alternative good enough?"*

## Problem & Solution

Engineering teams run multiple models and coding agents (Claude Code, OpenAI Codex, OpenCode, Google Antigravity, Gemini) without an objective way to know if switching from an expensive flagship model to a cheaper model preserves real-world task quality.

**SwitchSafe AI** pairs Nasiko's sandboxed replay evaluation pipeline (`/api/evals/*`) and router price book (`model_pricing`) with a statistical **Switch Safety Engine** and **AI Model Recommendation Engine** (`/api/switchsafe/*`).

## Architecture

```mermaid
flowchart LR
    UI["SwitchSafe AI 5-Page UI (/switchsafe/*)"] --> API["Axum Control Plane (/api/switchsafe/* & /api/evals/*)"]
    API --> SAFETY["Switch Safety Engine (Wilson 95% CI & Thresholds)"]
    API --> CATALOG["Model & Agent Catalog (model_pricing + llm_configs)"]
    API --> EVALS["Nasiko Replay Evals (Docker Sandbox + OpenCode)"]
    EVALS --> ROUTER["Nasiko LLM Router (/v1/*)"]
    ROUTER --> PG[(Postgres + pgvector)]
```

## Five-Page Experience & Auth

1. **Dashboard (`/switchsafe`)**: KPIs, Performance Overview (Chart/Table toggle), Top Models, Recent Activity (including price alert stub), AI Model Doctor, Budget Guardian, and SwitchSafe Verdict.
2. **AI Discovery (`/switchsafe/discovery`)**: Searchable catalogue separated into **AI Models**, **Coding Agents**, and **Platforms**, with provider/language filters, pricing, context windows, and comparison selection.
3. **Comparison & Evaluation (`/switchsafe/compare`)**: Battle Arena (2–5 models), AI Model Finder, Autopilot Router, Agent Command Centre, Playground, Prompt Optimizer, Custom Benchmarks, GitHub Intelligence (UI Demo), and History — backed by the Switch Safety Verdict (`SAFE_TO_SWITCH`, `REVIEW_REQUIRED`, `INSUFFICIENT_EVIDENCE`, `DO_NOT_SWITCH`).
4. **Intelligence & Reports (`/switchsafe/intelligence`)**: Model Health Score, Failure Intelligence, Spending Detective, Privacy Vault (secret redaction scanner), AI Vision Studio (consent-gated upload), Provider Availability Monitor, Cost Analytics, What-If Monthly Savings Simulator, Security & Privacy summary, Context Window Intelligence, Release Tracker, and Markdown report export.
5. **Workspace & Settings (`/switchsafe/settings`)**: Profile, Account & Sessions (email/phone verification, active sessions, sign out all devices, two-step account deletion), Project Memory, AI Wallet (demo), Integrations, Masked API Configuration, Budget Guardian limits, and Switch Safety thresholds (`min_sample_size`, `max_quality_drop_pct`).
6. **Account Sign In & Verification (`/switchsafe/auth`)**: Email and international E.164 phone OTP registration, sign-in, and account recovery.

## Backend API (`/api/switchsafe/*`)

| Route | Method | Description |
| --- | --- | --- |
| `/api/switchsafe/catalog` | `GET` | Models, coding agents, and platforms augmented from `model_pricing` & `llm_configs` |
| `/api/switchsafe/switch-safety` | `POST` | Computes Wilson 95% CI, cost per successful task, savings, and safety verdict |
| `/api/switchsafe/recommend` | `POST` | AI Model Recommendation Engine ranked by language, task, budget, and priority |
| `/api/switchsafe/battles` | `GET`, `POST` | List and persist Battle Arena comparison runs (`switchsafe_battles`) |
| `/api/switchsafe/benchmarks` | `GET`, `POST` | List and create custom benchmark suites (`switchsafe_benchmarks`) |
| `/api/switchsafe/settings` | `GET`, `PUT` | Load and update Budget Guardian & Switch Safety thresholds (`switchsafe_settings`) |
| `/api/switchsafe/autopilot` | `GET`, `PUT` | Read and update Autopilot Model Router policy (`switchsafe_autopilot_rules`) |
| `/api/switchsafe/autopilot/route` | `POST` | Route a task to simple vs complex model within cost ceiling (`switchsafe_routing_logs`) |
| `/api/switchsafe/projects` | `GET`, `POST` | List and create Personal Project Memory workspaces (`switchsafe_projects`) |
| `/api/switchsafe/projects/:id` | `DELETE` | Delete a Project Memory workspace |
| `/api/switchsafe/privacy/scan` | `POST` | Scan and redact API keys, GitHub tokens, AWS keys, and Bearer JWTs |
| `/api/switchsafe/auth/register` | `POST` | Register account with email or E.164 phone |
| `/api/switchsafe/auth/otp/send` | `POST` | Generate 6-digit SHA-256-hashed OTP with 10-minute TTL |
| `/api/switchsafe/auth/otp/verify` | `POST` | Verify OTP with 5-attempt limit |
| `/api/switchsafe/auth/me` | `GET` | Read current account verification profile |
| `/api/switchsafe/auth/sessions` | `GET` | List active user sessions |
| `/api/switchsafe/auth/logout-all` | `POST` | Revoke all active sessions |
| `/api/switchsafe/auth/account` | `DELETE` | Delete SwitchSafe user account |

## Setup & Running

### 1. Environment Configuration
Copy `.env.example` to `.env` and configure your local secrets (never commit `.env`):
- `SECRETS_ENCRYPTION_KEY`, `JWT_SECRET`, `AGENT_JWT_SECRET`, `ADMIN_PASSWORD`
- `OPENAI_API_KEY` (and optional Anthropic/Gemini keys configured via Settings → LLM router)
- `EVAL_ENABLED=true`
- `SWITCHSAFE_OTP_WEBHOOK_URL` (optional webhook endpoint for real email/SMS OTP delivery; if unset, `/api/switchsafe/auth/otp/send` fails closed with `503 provider_unconfigured`)

### 2. Full Stack (Docker Compose)
```sh
docker compose up -d
```
Open `http://localhost:8080/switchsafe`.

### 3. Frontend Development & Tests (Mock Mode)
```sh
cd ui
corepack pnpm install --frozen-lockfile
corepack pnpm exec vitest run shared/features/src/switchsafe/
corepack pnpm build
```

### 4. Backend Checks (Requires Rust 1.88+ & `protoc`)
```sh
cargo fmt --check
cargo check --workspace
cargo clippy --workspace -- -D warnings
cargo test -p nasiko-server switchsafe
```

## Feature Status

| Area | Status | Notes |
| --- | --- | --- |
| 5-page SwitchSafe UI + Auth UI (`/switchsafe/*`) | Implemented & Frontend Tested | ESLint `--max-warnings 0`, Vitest (26/26), Vite production build passing |
| Switch Safety Engine (`wilsonCi95`, 4 verdicts, min-sample guard) | Implemented & Tested | Unit tests in `safety.test.ts` and `safety.rs` |
| Phase 1 & 2 Backend (`migrations/0120_*.sql`, `0121_*.sql`, `server/src/switchsafe/*`) | Implemented (Awaiting Rust/Docker check) | Host lacks Rust 1.88+ / Docker; `cargo check/test` must run in CI or Docker |
| Autopilot Router, Project Memory, Privacy Vault, Account/OTP | Implemented & Frontend Tested | Backed by MSW handlers in mock mode and Axum handlers in `phase2.rs` / `auth.rs` |
| AI Vision Studio, AI Wallet, Spending Detective, Provider Monitor, GitHub Intelligence | UI Demo / Clearly Labeled Sample | Marked with `Illustrative Sample` provenance badges; no fake live claims |
| Replay Evals, Price Book, LLM Router | Reused from Nasiko | `/api/evals/*`, `model_pricing`, `llm_configs`, `trace_usage` |
