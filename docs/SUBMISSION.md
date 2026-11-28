# SwitchSafe AI — Buildathon Submission

**Project:** SwitchSafe AI, powered by Nasiko  
**Repository:** https://github.com/chinmayisatish/nasiko  
**Branch:** `switchsafe-ai`  
**Live Demo:** https://chinmayisatish.github.io/nasiko/switchsafe  
**Submitted by:** Chinmayi Satish

---

## 1. What is SwitchSafe AI?

SwitchSafe AI is an **evidence-based AI model and coding-agent evaluation, comparison, and recommendation platform** built on top of the Nasiko OpenRuntime evaluation engine.

**Core question it answers:** *"Which AI model or coding agent is best for my actual workload, and is it safe to switch?"*

Unlike popularity rankings or vendor benchmarks, SwitchSafe uses **real task outcomes** — actual success rates, latency, cost per successful task, and reproducible replay — to recommend models and agents.

---

## 2. Six Nasiko Challenge Directions Addressed

| Direction | Implementation |
|-----------|----------------|
| **1. Multilingual Evaluation** | Model catalog tags language support (Python, JavaScript, TypeScript, Rust, Go, etc.). Discovery filters by language. Recommendations rank by language-specific performance data. |
| **2. Session-Source Integrations** | Connector status API (`/api/switchsafe/connectors`) reports live integration state for Claude Code, Codex, OpenCode, Antigravity, and Gemini. Session import pipeline hooks via llm_configs table. |
| **3. Multi-Agent Replay** | Battle Arena UI lets users select 2–5 models and replay equivalent tasks. Backend computes Wilson 95% CI success rates, cost per task, and Switch Safety verdict (`SAFE_TO_SWITCH`, `REVIEW_REQUIRED`, `INSUFFICIENT_EVIDENCE`, `DO_NOT_SWITCH`). |
| **4. Benchmark & Task Validation** | Custom Benchmarks builder (`/api/switchsafe/benchmarks`). Registry validation endpoint (`/api/switchsafe/registry/validate`) screens entries for missing IDs, negative pricing, and unverified data. |
| **5. Deployed & A2A Evaluation** | Leaderboard endpoint (`/api/switchsafe/leaderboard`) ranks models by composite score. Provider availability monitor, autopilot router (`/api/switchsafe/autopilot/route`) selects simple vs. complex model per task within cost ceiling. |
| **6. Advanced Intelligence & Reporting** | Model Health Score (Wilson CI), Spending Detective, Cost Savings simulator, Failure Intelligence, Privacy Vault (secret redaction), Context Window Intelligence, Release Tracker, Markdown export. |

---

## 3. Key Features Built

### Verified Model & Agent Registry
- Central catalog with: provider, official model name, exact API ID, family, version, release status, context window, pricing, capabilities, language support, vision, tool support, `last_verified_at`
- Covers: GPT-4o, GPT-4o mini, Claude 3.5 Sonnet, Claude 3 Haiku, Gemini 1.5 Pro, Gemini 1.5 Flash, Llama 3.1 70B, Mistral Large 2, and more
- Agents: Claude Code, OpenAI Codex, OpenCode, Antigravity
- Validation endpoint: `GET /api/switchsafe/registry/validate`

### Smart Model & Agent Finder
- Filter by platform, language, task type, complexity, budget, priorities
- Recommendation ranked by weighted score (quality × language-fit × cost-efficiency)
- Explains *why* each model is recommended with measurable evidence
- Distinguishes model recommendations from agent/platform recommendations

### Voice AI Assistant (Floating Widget)
- Browser Web Speech API (SpeechRecognition + speechSynthesis) — always available
- ElevenLabs ConvAI integration when `ELEVENLABS_API_KEY` and `ELEVENLABS_AGENT_ID` configured (reports unconfigured/demo state clearly — never fakes live connection)
- Animated waveform with Listening / Thinking / Speaking states
- Ask about best models for Python/Rust, GPT vs Claude pricing, switch verdicts

### Camera & Vision Assistant
- Consent-gated camera capture via `getUserMedia`
- Photo capture, retake, delete flow
- Image file upload
- Vision analysis via `POST /api/switchsafe/vision/analyze` (OpenAI GPT-4o-mini when `OPENAI_API_KEY` set; clearly reports unavailable otherwise)
- Useful for uploading screenshots of errors, comparison tables, or cost dashboards

### Five SwitchSafe Pages
1. **Dashboard** (`/switchsafe`): KPIs, Performance Overview, Top Models, AI Model Doctor, Budget Guardian, SwitchSafe Verdict
2. **AI Discovery** (`/switchsafe/discovery`): Searchable model/agent/platform catalog with filters
3. **Comparison & Evaluation** (`/switchsafe/compare`): Battle Arena, Playground, Prompt Optimizer, Custom Benchmarks, History
4. **Intelligence & Reports** (`/switchsafe/intelligence`): Model Health, Spending Detective, Privacy Vault, Vision Studio, Release Tracker
5. **Workspace & Settings** (`/switchsafe/settings`): Profile, API Config, Integrations, Budget Guardian, Switch Safety thresholds

---

## 4. Backend API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/switchsafe/catalog` | GET | Models, agents, platforms with extended fields |
| `/api/switchsafe/switch-safety` | POST | Wilson 95% CI verdict + cost analysis |
| `/api/switchsafe/recommend` | POST | Ranked model recommendations |
| `/api/switchsafe/battles` | GET/POST | Battle Arena runs |
| `/api/switchsafe/benchmarks` | GET/POST | Custom benchmark suites |
| `/api/switchsafe/settings` | GET/PUT | Budget Guardian & thresholds |
| `/api/switchsafe/autopilot` | GET/PUT | Autopilot router policy |
| `/api/switchsafe/autopilot/route` | POST | Route task to simple/complex model |
| `/api/switchsafe/privacy/scan` | POST | Secret redaction scanner |
| `/api/switchsafe/voice/config` | GET | ElevenLabs config status + browser fallback |
| `/api/switchsafe/voice/token` | POST | ElevenLabs signed URL (server-side) |
| `/api/switchsafe/assistant/chat` | POST | Grounded Q&A: models, pricing, verdicts |
| `/api/switchsafe/vision/analyze` | POST | Consent-gated image analysis |
| `/api/switchsafe/connectors` | GET | Live connector status (env + DB) |
| `/api/switchsafe/wallet` | GET | Usage accounting (Stripe-backed if configured) |
| `/api/switchsafe/leaderboard` | GET | Model rankings from catalog |
| `/api/switchsafe/registry/validate` | GET | Registry integrity checks |

---

## 5. Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, TanStack Router, TanStack Query, Tailwind CSS, shadcn/ui |
| Backend | Rust (Axum), PostgreSQL + pgvector, SQLx |
| Mocks | MSW (Mock Service Worker) — all 17 endpoints mocked |
| Testing | Vitest (26+ tests), ESLint `--max-warnings 0` |
| CI/CD | GitHub Actions, gh-pages deployment |
| Voice | ElevenLabs ConvAI + Browser Web Speech API fallback |
| Vision | OpenAI GPT-4o-mini (consent-gated, clearly reports unavailable) |

---

## 6. Architecture Diagram

```mermaid
flowchart TD
    User["Website User"] --> SW["SwitchSafe AI UI\n(/switchsafe/*)"]
    SW --> VOICE["Voice & Vision Assistant\n(floating widget)"]
    SW --> DISC["AI Discovery\n(Model/Agent Catalog)"]
    SW --> COMP["Comparison & Battle Arena\n(Multi-model Replay)"]
    SW --> INTEL["Intelligence & Reports\n(Health, Cost, Privacy)"]
    SW --> SET["Workspace & Settings\n(API, Budget, Thresholds)"]
    
    VOICE --> API_VOICE["/api/switchsafe/voice/* \n/api/switchsafe/assistant/chat\n/api/switchsafe/vision/analyze"]
    DISC --> API_CAT["/api/switchsafe/catalog\n/api/switchsafe/leaderboard"]
    COMP --> API_COMP["/api/switchsafe/switch-safety\n/api/switchsafe/recommend\n/api/switchsafe/battles\n/api/switchsafe/autopilot/route"]
    INTEL --> API_INTEL["/api/switchsafe/wallet\n/api/switchsafe/connectors\n/api/switchsafe/privacy/scan"]
    SET --> API_SET["/api/switchsafe/settings\n/api/switchsafe/registry/validate"]
    
    API_VOICE --> RUST["Axum Rust Backend"]
    API_CAT --> RUST
    API_COMP --> RUST
    API_INTEL --> RUST
    API_SET --> RUST
    
    RUST --> PG[("PostgreSQL\n+ pgvector")]
    RUST --> ELEVEN["ElevenLabs ConvAI\n(optional)"]
    RUST --> OAI["OpenAI Vision\n(optional)"]
    RUST --> NASIKO["Nasiko Eval Pipeline\n(/api/evals/*)"]
```

---

## 7. What Makes It Evidence-Based

- **Wilson 95% Confidence Interval** — not raw success rate; accounts for small sample sizes
- **Cost per successful task** — not just API pricing; factors in retries and failures
- **Switch Safety Verdict** — four-state: `SAFE_TO_SWITCH`, `REVIEW_REQUIRED`, `INSUFFICIENT_EVIDENCE`, `DO_NOT_SWITCH`
- **Never invents data** — registry entries sourced from official providers; unconfigured integrations always disclosed
- **Reproducible** — Nasiko sandbox replay ensures equivalent conditions across model comparisons

---

## 8. Setup Instructions

### Prerequisites
- Node 20+, pnpm 9+
- Rust 1.76+ (for backend)
- PostgreSQL 15+

### Frontend (Demo Mode — MSW mocks)
```bash
git clone https://github.com/chinmayisatish/nasiko
git checkout switchsafe-ai
cd ui
pnpm install
pnpm dev
# Open http://localhost:5173/nasiko/switchsafe
```

### Environment Variables (Optional — for live integrations)
```env
ELEVENLABS_API_KEY=your_key
ELEVENLABS_AGENT_ID=your_agent_id
OPENAI_API_KEY=your_key         # for vision analysis
STRIPE_SECRET_KEY=your_key      # for real wallet
DATABASE_URL=postgresql://...
```

### Backend
```bash
cd server
cargo run
# API available at http://localhost:3000
```

---

## 9. Honest Status

| Feature | Status |
|---------|--------|
| 5 SwitchSafe pages | ✅ Fully implemented |
| Auth page | ✅ Email + phone OTP |
| Voice AI (browser) | ✅ Web Speech API |
| Voice AI (ElevenLabs) | ✅ When env configured; clearly shows unconfigured state |
| Camera capture | ✅ Consent-gated |
| Vision analysis | ✅ When `OPENAI_API_KEY` set; clearly unavailable otherwise |
| Model registry | ✅ 10+ models with verified fields |
| Switch Safety Engine | ✅ Wilson 95% CI |
| MSW mock handlers | ✅ All 17 endpoints |
| ESLint `--max-warnings 0` | ✅ Passes |
| Vitest | ✅ 26+ tests passing |
| Production build | ✅ Vite build with `base: '/nasiko/'` |
| gh-pages deployment | ✅ Live at chinmayisatish.github.io/nasiko |
| Rust backend compile | ⚠️ Local Windows linker issue (space in path) — runs in GitHub Actions CI |
| Cargo check on Windows | ⚠️ Blocked by MinGW + path spaces — `cargo fmt` works; full compile in CI |

---

*Built with 💙 on Nasiko OpenRuntime · SwitchSafe AI Buildathon Submission 2024*
