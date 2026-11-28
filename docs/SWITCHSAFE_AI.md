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

## Five-Page Experience

1. **Dashboard (`/switchsafe`)**: KPIs, Performance Overview (Chart/Table toggle), Top Models, Recent Activity, AI Model Doctor, Budget Guardian, and SwitchSafe Verdict.
2. **AI Discovery (`/switchsafe/discovery`)**: Searchable catalogue separated into **AI Models**, **Coding Agents**, and **Platforms**, with provider/language filters, pricing, context windows, and comparison selection.
3. **Comparison & Evaluation (`/switchsafe/compare`)**: Battle Arena (2–5 models), AI Model Finder, Playground, Prompt Optimizer, Custom Benchmarks, and History — backed by the Switch Safety Verdict (`SAFE_TO_SWITCH`, `REVIEW_REQUIRED`, `INSUFFICIENT_EVIDENCE`, `DO_NOT_SWITCH`).
4. **Intelligence & Reports (`/switchsafe/intelligence`)**: Model Health Score, Failure Intelligence, Cost Analytics, What-If Monthly Savings Simulator, Security & Privacy summary, Context Window Intelligence, Release Tracker, and Markdown report export.
5. **Workspace & Settings (`/switchsafe/settings`)**: Profile, Integrations, Masked API Configuration, Budget Guardian limits, and Switch Safety thresholds (`min_sample_size`, `max_quality_drop_pct`).

## Backend API (`/api/switchsafe/*`)

| Route | Method | Description |
| --- | --- | --- |
| `/api/switchsafe/catalog` | `GET` | Models, coding agents, and platforms augmented from `model_pricing` & `llm_configs` |
| `/api/switchsafe/switch-safety` | `POST` | Computes Wilson 95% CI, cost per successful task, savings, and safety verdict |
| `/api/switchsafe/recommend` | `POST` | AI Model Recommendation Engine ranked by language, task, budget, and priority |
| `/api/switchsafe/battles` | `GET`, `POST` | List and persist Battle Arena comparison runs (`switchsafe_battles`) |
| `/api/switchsafe/benchmarks` | `GET`, `POST` | List and create custom benchmark suites (`switchsafe_benchmarks`) |
| `/api/switchsafe/settings` | `GET`, `PUT` | Load and update Budget Guardian & Switch Safety thresholds (`switchsafe_settings`) |

## Setup & Running

### 1. Environment Configuration
Copy `.env.example` to `.env` and configure your local secrets (never commit `.env`):
- `SECRETS_ENCRYPTION_KEY`, `JWT_SECRET`, `AGENT_JWT_SECRET`, `ADMIN_PASSWORD`
- `OPENAI_API_KEY` (and optional Anthropic/Gemini keys configured via Settings → LLM router)
- `EVAL_ENABLED=true`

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

- **Implemented & Frontend Tested**: 5-page SwitchSafe UI (`/switchsafe/*`), Switch Safety statistical engine (`wilsonCi95`, 4 verdicts, minimum sample guard), MSW mock handlers, Vitest unit & component tests, Production Vite build.
- **Implemented in Backend (Awaiting Rust/Docker build verification)**: `migrations/0120_switchsafe.sql`, `server/src/switchsafe/` (`types.rs`, `safety.rs`, `catalog.rs`, `api.rs`, `mod.rs`) wired into `server/src/lib.rs`.
- **Reused from Nasiko**: `/api/evals/*` replay evaluation pipeline, `model_pricing` & `StaticPriceBook`, `llm_configs`, `trace_usage`.
- **Known Limitations**: Live replay evals require Docker daemon + GitHub OAuth + Claude Code sessions; on hosts without Rust/Docker running, SwitchSafe UI operates in clearly labelled `Illustrative Sample` mode via MSW.
