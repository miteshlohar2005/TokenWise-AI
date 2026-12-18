# TokenWise AI — LLM Cost Optimizer

## Project Overview

TokenWise AI is a developer-focused B2B SaaS platform for modeling, analyzing, and reducing Large Language Model (LLM) API spend without requiring API keys or mandatory user login. Users can enter workloads manually or describe traffic in plain English (`Describe with AI`), review extracted parameters with explicit `Provided`, `Inferred`, and `Missing` indicators, compute deterministic savings across **19 active verified models from 7 providers** (with 17 historical/retired models archived separately), and export or share verified optimization reports.

---

## Core Features

- **Landing Page (`/`)**: Responsive B2B SaaS landing page with two-column hero, illustrative dashboard preview, supported provider catalog, feature breakdown, workflow overview, privacy guarantees, accessible FAQ accordions, and mobile performance score `90` (`96` A11y / `96` Best Practices).
- **Optimizer Workspace (`/optimizer`)**:
  - **Manual 9-Field Editor**: Grouped across Model Configuration (`provider`, `model`), Usage Metrics (`monthlyRequests`, `averageInputTokens`, `averageOutputTokens`), Workload Requirements (`taskType`, `qualityRequirement`), and Optimization Opportunities (`repeatedInputPrefix`, `batchEligibleRequests`), synchronized dynamically with [`pricingRegistry`](./src/lib/pricing/registry.ts).
  - **AI Workload Intake (`AIWorkloadIntake`)**: Optional natural-language extraction (`1–4,000` chars via `POST /api/ai/extract-workloads`) with editable review, field status attribution (`Provided`/`Inferred`/`Missing`), unsupported-model warnings without silent replacement, and manual fallback.
  - **Portfolio Management**: Add, duplicate, remove, and reset confirmation flows with versioned `localStorage` draft persistence (`tokenwise-ai:workload-draft:v1`).
- **Deterministic Cost Engine (`src/lib/cost-engine/optimizer.ts`)**:
  - Calculates baseline and optimized costs using model substitution, `80/20` task-aware routing (`code-generation`, `rag`, `agentic`), verified prompt caching (respecting per-model `minCacheablePrefixTokens`, Anthropic 5m `cachedWritePricePerMillion`, and storage-fee exclusions), batch processing, long-context tiers (`>272k` / `>100k`), non-stackable Groq batch/cache rules, and a modeled 20% Meterline discount.
  - Uses largest-remainder integer-cent allocation (`allocateCentsExactly`) so incremental savings rows always reconcile cleanly to total monthly savings.
- **Reports, PDF, Sharing, Lead Capture & Price Alerts**:
  - **Private & Explicit Public Reports**: Signed `HttpOnly` anonymous `tokenwise_sid` session cookies (`SESSION_SECRET`), recursive canonical SHA-256 fingerprints, idempotent `POST /api/reports` (`201`/`200`/`409`), owner-consented `POST /api/reports/[publicId]/publish`, allowlisted `/reports/[publicId]` pages, and `404` for unpublished IDs.
  - **Real PDF & Social Sharing**: Multi-page binary PDF downloads (`pdf-lib` at `/api/reports/[publicId]/pdf`), dynamic `1200x630` PNG Open Graph cards (`next/og`), Copy Link with fallback, LinkedIn, X, and Native Web Share.
  - **Lead Capture & Resend Email (`POST /api/leads`)**: Session-owned lead capture, Redis rate limits, PostgreSQL deduplication, idempotent delivery tracking (`email_deliveries`), and XSS-escaped HTML/text summaries.
  - **Thresholds & Price Alerts**: Conditional CTAs (`>$1,000/mo` Meterline consultation, `<$50/mo` modest-savings alert form), explicit consent, and SHA-256 token non-mutating `GET` + confirmation `POST` unsubscribe (`/api/price-alerts/unsubscribe`, `/unsubscribe`).

---

## Technology Stack

| Category | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router + Turbopack) + React 19 |
| Language & Styling | TypeScript (`strict: true`), Tailwind CSS v4 (`@theme` in `src/styles/globals.css`), Lucide React |
| Validation & Forms | React Hook Form + Zod (`src/forms/cost-form.schema.ts`) |
| AI Extraction | `@google/genai` server-side structured output |
| Database & Storage | Supabase PostgreSQL (`@supabase/supabase-js` + `server-only`, default-deny RLS) + client `localStorage` |
| Rate Limit & Budget | Upstash Redis REST / `ioredis` adapter with atomic Lua `EVAL` scripts |
| Email & PDF | Resend SDK + `pdf-lib` multi-page PDF generator |
| Testing | Vitest 5 (`resolve.tsconfigPaths: true`, `vitest.setup.ts`, `jsdom` + V8 coverage) — 244 tests across 31 suites |

---

## Architecture Overview

```text
Browser UI (/ , /optimizer , /reports/[publicId] , /unsubscribe)
  └── Client Components (dynamic split AIWorkloadIntake, ResultsDashboard, LeadCaptureForm, ShareReportActions, PriceAlertForm)
        │
        ▼ (Strict server-only API boundary)
Next.js Route Handlers (src/app/api/*)
  ├── POST /api/ai/extract-workloads   -> Rate Limit + $5/day Redis Lua Budget + Gemini
  ├── POST /api/reports                -> Signed Session + Server Recalculation + Supabase
  ├── GET  /api/reports/[publicId]     -> Allowlisted Public JSON (404 if private)
  ├── POST /api/reports/[publicId]/publish -> Owner-only Consent Toggle
  ├── GET  /api/reports/[publicId]/pdf -> pdf-lib Binary PDF (Owner or Published)
  ├── POST /api/leads                  -> Owner Check + Rate Limits + Postgres + Resend
  └── POST /api/price-alerts (+ /unsubscribe) -> Consent + SHA-256 Token Hash
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [FOLDER_STRUCTURE.md](./FOLDER_STRUCTURE.md) for full details.

---

## Five Key Technical Trade-Offs

1. **Deterministic TypeScript Cost Engine vs. LLM Calculations**: Keeping financial math strictly in TypeScript rather than delegating estimates to Gemini guarantees zero hallucinated pricing, exact cent-level ledger reconciliation, offline execution without credentials, and full auditability, at the cost of manually maintaining `pricingRegistry` against vendor doc changes.
2. **Gemini Structured Schema Subset vs. Strict Client Bounds**: Stripping `minimum`/`maximum` and `minItems`/`maxItems` constraints from Gemini `responseJsonSchema` prevented `400 INVALID_ARGUMENT ("too many states for serving")` failures while pushing exact range validation and alias normalization into server-side Zod schemas.
3. **Server-Only Default-Deny Supabase RLS vs. Direct Client SDK**: Importing Next.js `server-only`, using `SUPABASE_SECRET_KEY` exclusively, revoking `PUBLIC`/`anon`/`authenticated` table grants, and returning explicit nested Zod projections eliminates accidental email/company leaks across reports at the expense of routing reads/writes through Next.js API handlers.
4. **Active Registry Separation vs. Flat Model Table**: Splitting `19` active verified models from `17` `historicalModels` and leaving unmet economical tiers empty on DeepSeek/Groq avoids fabricated pricing or broken legacy drafts while adding extra validation recovery UI for saved unsupported drafts.
5. **Dynamic Client Code Splitting vs. Single Monolithic Bundle**: Deferring `AIWorkloadIntake`, `ResultsDashboard`, lead/alert/share UI, and calculation invocation via `next/dynamic` raised mobile Lighthouse `/optimizer` Performance from `81` (`820 ms` TBT) to `97` (`190 ms` TBT), requiring async settlement waits in DOM integration tests.

---

## Quick Start & Environment Setup

### Prerequisites
- Node.js `>= 20.x`
- npm (`--legacy-peer-deps` recommended for `npm ci` while optional `@testing-library/dom` is omitted)

### Installation & Local Run

```bash
# 1. Install dependencies
npm ci --legacy-peer-deps

# 2. Copy environment template (never commit .env.local)
cp .env.example .env.local

# 3. Start local development server (manual workspace & cost engine work without external keys)
npm run dev
```

### Environment Variables (`.env.example`)
- **Database (Required for Persistence/Public Reports/Leads/Alerts)**: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY` (migrations `001`–`004` live-verified; `005`–`006` reported applied by developer pending remote schema verification).
- **AI Intake & Rate Limiting**: `GEMINI_API_KEY`, `GEMINI_MODEL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (fails closed with HTTP `503` and manual fallback when unavailable).
- **Sessions, URLs & Email**: `SESSION_SECRET` (`>= 16` chars), `NEXT_PUBLIC_APP_URL`, `APP_BASE_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (requires verified DNS domain for production delivery), `RESEND_REPLY_TO_EMAIL`.
- **Optional Guardrails & CTAs**: `AI_DAILY_BUDGET_USD=5`, `LLM_DAILY_SPEND_CAP_USD=5`, `AI_MAX_INPUT_CHARS=4000`, `AI_MAX_OUTPUT_TOKENS=2048`, `AI_REQUEST_TIMEOUT_MS=25000`, `AI_RATE_LIMIT_REQUESTS=5`, `AI_RATE_LIMIT_WINDOW_SECONDS=60`, `TRUST_PROXY_HEADERS=false`, `RATE_LIMIT_SALT`, `NEXT_PUBLIC_METERLINE_BOOKING_URL`.

---

## Testing & Quality Verification

```bash
# Lint (--max-warnings 0) & strict TypeScript check
npm run lint
npm run typecheck

# Full automated suite (31 files, 244 tests + V8 coverage)
npm test

# Watch mode or targeted registry integrity check
npm run test:watch
npx vitest run __tests__/pricing/registry-integrity.test.ts --coverage.enabled=false

# Production build
npm run build
```

See [TESTS.md](./TESTS.md) for the complete test suite inventory.

---

## Deployment Instructions (Vercel)

1. Verify remote Supabase schema state for migrations `001`–`006` without blindly dropping/reapplying existing tables.
2. Import the repository into Vercel with install command `npm ci --legacy-peer-deps` and build command `npm run build`.
3. Add all required server-only environment variables (`SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_*`, `RESEND_*`, `SESSION_SECRET`) plus `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_APP_URL` set to your production domain.
4. Verify your Resend sending domain DNS (`RESEND_FROM_EMAIL`) for unrestricted transactional email delivery.
5. After deployment, run Lighthouse on `/`, `/optimizer`, and a live published `/reports/<publicId>`.

---

## Deployment, Screenshots & Demo Links (Pending User Assets)

- **Live Deployed URL**: `[Pending Vercel deployment — developer to add verified production URL]`
- **Demo Video Link**: `[Pending walkthrough recording — developer to add link]`
- **Screenshots (3 Required Before Final Submission)**:
  1. Landing Page (`/`): `[Pending capture — developer to add screenshot path]`
  2. Optimizer Workspace & AI Intake (`/optimizer`): `[Pending capture — developer to add screenshot path]`
  3. Optimization Results Dashboard / Shared Report / PDF Export: `[Pending capture — developer to add screenshot path]`

---

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) | [DEVLOG.md](./DEVLOG.md) | [BUILD_LOG.md](./BUILD_LOG.md) | [FINAL_REPORT.md](./FINAL_REPORT.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) | [MODEL_TIERS.md](./MODEL_TIERS.md) | [PROMPTS.md](./PROMPTS.md) | [TESTS.md](./TESTS.md)
- [DESIGN.md](./DESIGN.md) | [PHASES.md](./PHASES.md) | [FOLDER_STRUCTURE.md](./FOLDER_STRUCTURE.md) | [PRD.md](./PRD.md) | [RULES.md](./RULES.md)
- [GTM.md](./GTM.md) | [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) | [METRICS.md](./METRICS.md) | [LANDING_COPY.md](./LANDING_COPY.md) | [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) | [RETRO.md](./RETRO.md)

## License

MIT License — Author: **Mitesh Lohar** ([@miteshlohar2005](https://github.com/miteshlohar2005))
