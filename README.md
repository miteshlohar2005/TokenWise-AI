# TokenWise AI — LLM Cost Optimizer

## Overview

TokenWise AI is a developer-focused LLM Cost Optimizer web application built with Next.js App Router, TypeScript, Tailwind CSS v4, Zod, and a deterministic financial optimization engine. Users can configure AI workloads manually or describe them in natural language (`Describe with AI`), review extracted parameters with explicit `Provided`, `Inferred`, and `Missing` indicators, and compute deterministic cost savings across 19 active verified models from 7 provider groups (with 17 historical/retired models archived separately).

## Architecture & Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 16.5 (App Router + Turbopack) |
| Language | TypeScript (`strict: true`) |
| Styling | Tailwind CSS v4 (`@theme` tokens in `src/styles/globals.css`) |
| UI & Icons | Custom accessible UI primitives + Lucide React |
| Forms & Validation | React Hook Form + Zod (`src/forms/cost-form.schema.ts` synced with `pricingRegistry`) |
| AI Intake (Optional) | `@google/genai` server-side structured extraction (`POST /api/ai/extract-workloads`) |
| Rate Limit & Spend Cap | Upstash Redis REST / `ioredis` adapter with atomic Lua `EVAL` enforcement |
| Testing | Vitest 5 (`tsconfigPaths: true`, `vitest.setup.ts`, `jsdom`) | 244 deterministic tests across 31 test files |
| Client Persistence | `localStorage` (`tokenwise-ai:workload-draft:v1`) |

## Quick Start

### Prerequisites
- Node.js >= 18.17
- npm

### Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local
# Recommend `npm ci --legacy-peer-deps` on clean installs while `@testing-library/dom` is omitted

# 3. Optional for "Describe with AI": add GEMINI_API_KEY, GEMINI_MODEL,
#    UPSTASH_REDIS_REST_URL, and UPSTASH_REDIS_REST_TOKEN to .env.local.
#    Manual entry and cost optimization run without API keys.

# 4. Run development server
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (`localhost:3000`) |
| `npm run build` | Produce Next.js production build |
| `npm run lint` | Run ESLint (`--max-warnings 0`) |
| `npm run typecheck` | Run TypeScript strict type check (`tsc --noEmit`) |
| `npm test` | Run full Vitest test suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Implemented Capabilities (Phases 1–4.8)

### Phase 4: Report Persistence, Sharing, PDF, Lead Capture & Price Alerts
- **Session-Scoped Idempotent Reports (`POST /api/reports`)**: Signed HttpOnly `tokenwise_sid` session cookies (`src/lib/security/session.ts`), recursive canonical SHA-256 workload/pricing fingerprints (`src/lib/security/canonical-serializer.ts`), server-authoritative deterministic optimization across all levers (Model Substitution, 80/20 Intelligent Routing, Prompt Caching, Batch Processing, 20% Meterline Discount), and immutable persistence (`201` created, `200` matching retry, `409` conflict on payload mismatch).
- **Lead Capture & Transactional Email (`POST /api/leads`, `src/lib/email-service.ts`, `LeadCaptureForm`)**: Results stay accessible without email or login. Lead submission verifies caller session ownership, enforces Redis fail-closed rate limits (IP, recipient, report), deduplicates via PostgreSQL unique constraint, reserves `email_deliveries` idempotently, and delivers HTML-escaped + plain-text summaries via Resend without leaking private report URLs.
- **Explicit Public Reports (`POST /api/reports/[publicId]/publish`, `GET /api/reports/[publicId]`, `/reports/[publicId]`)**: Saving remains private until explicit user publication consent; unpublished or invalid IDs return `404`. Public views enforce nested Zod allowlists (`publicOptimizationReportSchema`).
- **Real Multi-Page PDF Download (`GET /api/reports/[publicId]/pdf`, `src/lib/reports/pdf-generator.ts`)**: `pdf-lib` binary PDF generator with financial summary, workload breakdown, pricing sources/dates, assumptions, limitations, and page numbers. Accessible to owning sessions or publicly when published.
- **Dynamic Open Graph & Social Sharing (`src/app/reports/[publicId]/opengraph-image.tsx`, `ShareReportActions`)**: `1200x630` PNG image generation (`next/og`), dynamic `generateMetadata` using `NEXT_PUBLIC_APP_URL`, Copy Link with clipboard fallback, LinkedIn, X, Native Web Share API, and Download PDF.
- **Savings Threshold CTA & Price Alerts (`BusinessCTA`, `/api/price-alerts`, `/api/price-alerts/unsubscribe`, `/unsubscribe`)**: Thresholds at `> $1,000` (Meterline consultation CTA), `< $50` (honest modest-savings messaging + price alert signup), and `$50–$1,000` inclusive (actionable recommendations). Price alerts use explicit consent, SHA-256 hashed unsubscribe tokens, and non-mutating `GET` + confirmation `POST` unsubscribe handling.

### Phase 4.1: Supabase Database Foundation
- **Server-only Supabase client (`src/lib/supabase-client.ts`)**: Enforces Next.js `server-only` package isolation; uses `SUPABASE_SECRET_KEY` exclusively with browser session persistence disabled; provides `checkSupabaseStatus()` / `verifySupabaseConnectivity()` distinguishing API reachability from confirmed schema tables.
- **Ordered database migrations (`supabase/migrations/20240101_001` through `004`)**: Creates `optimization_reports`, `leads`, `price_alert_subscriptions`, and `email_deliveries` tables.
- **Strict default-deny Row Level Security (RLS)**: RLS is enabled on all 4 tables with table privileges revoked from `PUBLIC`, `anon`, and `authenticated` (no public-read or unrestricted authenticated `SELECT` policies); `service_role` only. Public report previews are served strictly through server-side allowlisted field projections (`reportsRepository.getPublicReportByPublicId`).
- **Database integrity & immutability**: Snapshot immutability trigger on `optimization_reports`, exact monetary reconciliation `CHECK` constraints, email normalization triggers and concurrent-safe unique indexes on `leads (report_id, lower(email))` and nullable `price_alert_subscriptions` (`WHERE report_id IS NULL` and `WHERE report_id IS NOT NULL`), SHA-256 hex check on `unsubscribe_token_hash`, and unique `idempotency_key` tracking in `email_deliveries`.
- **Zod-validated schemas & server-only repositories (`src/lib/supabase-types.ts`, `src/lib/repositories/`)**: Typed interfaces and repositories with conflict/error classes (`DuplicateRecordError`, `ImmutableRecordError`, `DatabaseOperationError`).

### Phase 1–3 (previously listed)

1. **Landing Page (`/`)**: Responsive navbar, two-column hero, illustrative dashboard preview, 7 supported AI providers, feature grid, workflow explanation, privacy guarantees, accessible FAQ accordions, and footer.
2. **Optimizer Workspace (`/optimizer`)**:
   - **Manual Entry**: Nine-field validated workload editor grouped by Model Configuration, Usage Metrics, Workload Requirements, and Optimization Opportunities, synchronized dynamically with `pricingRegistry`.
   - **Describe with AI (`AIWorkloadIntake`)**: Natural-language input (`1–4,000` chars) backed by `/api/ai/extract-workloads`, editable workload review with `Provided` / `Inferred` / `Missing` field indicators, explicit unsupported-model warnings without silent substitution, and confirm-to-portfolio integration.
   - **Portfolio Management**: Add, duplicate, remove, and confirmed reset actions with `localStorage` draft persistence.
3. **Deterministic Cost Engine & Results Dashboard**:
   - Full-precision intermediate math across quality-constrained model substitution, verified prompt caching (`>= 1,024` repeated prefix tokens, cache-write checks), verified batch pricing checks, and separate 20% Meterline committed discount.
   - Largest-remainder integer-cent reconciliation (`allocateCentsExactly`) ensuring displayed incremental breakdown rows equal total monthly savings with zero penny discrepancy.
   - Results dashboard displaying cost summary, savings chart, incremental breakdown, per-workload recommendations, up to 3 alternative models, pricing sources, assumptions, skipped reasons, and conditional business CTA.

## Security Model

- **Server-only credentials**: `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` never enter client bundles or `localStorage`.
- **Private database isolation**: Public clients (`anon` and `authenticated` roles) have zero direct `SELECT`/`INSERT`/`UPDATE`/`DELETE` privileges on `optimization_reports`, `leads`, `price_alert_subscriptions`, or `email_deliveries`; future public report endpoints expose only explicitly allowlisted `PublicOptimizationReport` fields server-side.
- **Atomic `$5` Daily Budget Cap (`src/lib/security/ai-budget.ts`)**: Lua `EVAL` reserves conservative per-request ceilings across concurrent requests and every retry attempt (`budget:{YYYY-MM-DD}` + `budget:reservation:{YYYY-MM-DD}`), accounts for `thoughtsTokenCount`, settles idempotently against the reservation's UTC day across midnight rollovers, and never releases reservations when upstream billing is uncertain (e.g., timeouts or 5xx failures).
- **Atomic Spoof-Resistant Rate Limiting (`src/lib/security/rate-limit.ts`, `client-ip.ts`)**: Single-round-trip Lua `EVAL` window enforcement with SHA-256 bucket hashing that ignores client-spoofable forwarded headers unless `VERCEL=1` or `TRUST_PROXY_HEADERS=true`.
- **Fail-Closed & Sanitized Errors**: Redis outages fail closed (`HTTP 503`) with manual-entry fallback; server logs and HTTP error responses never expose API keys, Redis tokens, or raw user descriptions.

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md)
- [PROMPTS.md](./PROMPTS.md)
- [MODEL_TIERS.md](./MODEL_TIERS.md)
- [TESTS.md](./TESTS.md)
- [BUILD_LOG.md](./BUILD_LOG.md)
- [FINAL_REPORT.md](./FINAL_REPORT.md)

## License

MIT License — Author: **Mitesh Lohar** ([@miteshlohar2005](https://github.com/miteshlohar2005))
