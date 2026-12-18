# ARCHITECTURE.md — System Architecture

## 1. High-Level Architecture

```
Browser Client (Next.js App Router)
├── /                       Landing page
├── /optimizer              Interactive AI & manual AI Cost Optimization Workspace
│     ├── Manual Entry + Describe with AI (AIWorkloadIntake)
│     └── CalculateSavingsPanel -> Deterministic Cost Engine -> ResultsDashboard
│           -> Save Report / Download PDF / Publish & Share / LeadCaptureForm / PriceAlertForm
├── /reports/[publicId]     Public immutable report page + dynamic metadata + OG image
└── /unsubscribe            Explicit POST confirmation unsubscribe UI

Server Route Handlers (Next.js App Router API)
├── POST / PUT /api/ai/extract-workloads   ($5/day Redis Lua budget + rate limits + Gemini)
├── POST / PUT /api/reports                (Signed anonymous session + idempotent snapshot persistence)
├── GET        /api/reports/[publicId]     (Allowlisted published report JSON; 404 if private)
├── POST       /api/reports/[publicId]/publish (Owner-only explicit publication)
├── GET        /api/reports/[publicId]/pdf (pdf-lib binary PDF; owner or published)
├── POST / PUT /api/leads                  (Owner check, rate limits, lead DB, Resend transactional email)
├── POST       /api/price-alerts           (Consent + Redis limits + SHA-256 unsubscribe token hash)
└── GET / POST /api/price-alerts/unsubscribe (Non-mutating GET; idempotent POST token hash update)
```

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 16.5 (App Router + Turbopack) | Full-stack React framework & server API route handler |
| **Language** | TypeScript (`strict: true`) | End-to-end static type safety |
| **Styling** | Tailwind CSS v4 (`@theme`) | Utility-first CSS & design tokens |
| **UI & Icons** | Custom UI primitives + Lucide React | Accessible UI components + icons |
| **Database** | Supabase (`@supabase/supabase-js` + `server-only`) | Server-only Postgres client & immutable report/lead/subscription/delivery repositories |
| **Forms** | React Hook Form + Zod | Form validation synchronized with `pricingRegistry` |
| **AI Extraction** | `@google/genai` (server-side only) | Optional structured JSON extraction for natural-language workload descriptions |
| **Rate Limit & Budget** | Upstash Redis REST / `ioredis` adapter with Lua `EVAL` | Atomic sliding/fixed-window rate limiting and `$5`/UTC-day spend enforcement |
| **Testing** | Vitest 5 + `jsdom` (`tsconfigPaths: true`, `vitest.setup.ts`) | 244 deterministic tests across 31 suites (zero `act`/deprecation warnings) |
| **Persistence** | `localStorage` | Client-side workload draft persistence (`tokenwise-ai:workload-draft:v1`) |

## 3. Directory Structure

```
TokenWise AI/
├── src/
│   ├── app/
│   │   ├── layout.tsx                        # Root layout
│   │   ├── page.tsx                          # Landing page
│   │   ├── optimizer/page.tsx                # Canonical optimizer workspace
│   │   ├── reports/[publicId]/page.tsx       # Public immutable report page + dynamic metadata
│   │   ├── reports/[publicId]/opengraph-image.tsx # Dynamic 1200x630 PNG OG image
│   │   ├── unsubscribe/page.tsx              # Price alert unsubscribe confirmation page
│   │   ├── costs/form/page.tsx               # Redirects to /optimizer
│   │   ├── api/
│   │   │   ├── ai/extract-workloads/route.ts # Server-side AI extraction route
│   │   │   ├── leads/route.ts                # Lead capture & Resend delivery endpoint
│   │   │   ├── price-alerts/route.ts         # Price alert subscription endpoint
│   │   │   ├── price-alerts/unsubscribe/route.ts # Non-mutating GET + idempotent POST unsubscribe
│   │   │   ├── reports/route.ts              # Server-side session-scoped report persistence
│   │   │   └── reports/[publicId]/           # GET public JSON, POST publish, GET pdf
│   ├── components/
│   │   ├── ui/                               # Button, FormField, SectionHeading
│   │   ├── layout/                           # Navbar, Footer
│   │   ├── landing/                          # HeroPreview, FeatureCard, ProviderList, FAQAccordion
│   │   ├── optimizer/                        # OptimizerWorkspace, AIWorkloadIntake, WorkloadCard, CalculateSavingsPanel
│   │   ├── alerts/                           # PriceAlertForm, UnsubscribeClient
│   │   ├── reports/                          # PublicReportView, ShareReportActions
│   │   └── results/                          # ResultsDashboard, CostSummary, SavingsBreakdown, SavingsChart, WorkloadResults, ModelRecommendations, AssumptionsPanel, BusinessCTA, LeadCaptureForm
│   ├── forms/
│   │   └── cost-form.schema.ts               # Zod schema synchronized with pricingRegistry
│   ├── lib/
│   │   ├── ai/                               # prompts.ts, extraction-schema.ts, gemini.ts, extract-workloads.ts, types.ts
│   │   ├── alerts/                           # price-alert-service.ts (unsubscribe tokens & snapshot diffs)
│   │   ├── cost-engine/                      # optimizer.ts (incl. 80/20 routing), types.ts, baseline.ts, index.ts
│   │   ├── pricing/                          # Canonical verified pricing registry & types
│   │   ├── reports/                          # report-generation.ts, public-report-service.ts, pdf-generator.ts
│   │   ├── repositories/                     # reports, leads, price-alert-subscriptions, email-deliveries (server-only)
│   │   ├── security/                         # redis.ts, rate-limit.ts, ai-budget.ts, client-ip.ts, session.ts, canonical-serializer.ts, operation-ids.ts, types.ts
│   │   ├── email-service.ts                  # Server-only Resend transactional email templates & escaping
│   │   ├── supabase-client.ts                # Server-only Supabase client (SUPABASE_SECRET_KEY) & connectivity/schema check
│   │   ├── supabase-types.ts                 # Zod schemas, Database types, email normalizer, typed conflict/immutable errors
│   │   ├── storage.ts                        # Versioned localStorage persistence
│   │   └── utils.ts                          # Compact formatting & label helpers
│   └── styles/
│       └── globals.css                       # Tailwind CSS v4 @theme globals
├── supabase/
│   └── migrations/                           # Ordered PostgreSQL schema, constraints & strict service_role RLS migrations
├── __tests__/
│   ├── ai/                                   # Gemini finish/error handling & schema normalization tests
│   ├── api/                                  # API route handler tests
│   ├── components/                           # Workspace, CalculateSavings, and AIWorkloadIntake UI integration tests
│   ├── cost-engine/                          # Cost engine, caching regression, and rounding tests
│   ├── forms/                                # Form validation tests
│   ├── lib/                                  # Storage persistence & report generation tests
│   ├── pricing/                              # Registry & schema consistency tests
│   ├── security/                             # Atomic budget, retry, UTC rollover, Redis fail-closed & rate-limit tests
│   └── supabase/                             # Server-only isolation, env validation, public/private separation & constraint tests
└── .env.example                              # Environment variable documentation (no secrets)
```

## 4. Key Architecture & Security Decisions

### 4.1 Strict Client / Server Isolation
- All Gemini credentials (`GEMINI_API_KEY`), Redis credentials (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), budget accounting, and rate limiting execute strictly inside server-side modules and `/api/ai/extract-workloads`.
- Manual workload editing and `optimizePortfolio` execute deterministically without exposing server secrets or requiring AI credentials.
- Report generation (`POST /api/reports`) performs server-side financial recalculation and never trusts client-submitted financial totals.

### 4.5 Supabase Database Foundation (Phase 4.1)
- **True Server-Only Isolation (`server-only`)**: `src/lib/supabase-client.ts` and all four repositories (`src/lib/repositories/*.ts`) import the Next.js `server-only` package so Client Component imports fail builds immediately. Uses `SUPABASE_SECRET_KEY` exclusively with `autoRefreshToken: false`, `persistSession: false`, and `detectSessionInUrl: false`.
- **Fail-Closed Connectivity & Schema Verification**: `checkSupabaseStatus()` and `verifySupabaseConnectivity()` distinguish environment configuration, REST API reachability, and verified existence of all four tables (`optimization_reports`, `leads`, `price_alert_subscriptions`, `email_deliveries`).
- **Strict Default-Deny RLS (`supabase/migrations/20240101_001` through `004`)**: RLS is enabled on all four tables, all `anon` / `authenticated` / public-read policies are excluded, table privileges are explicitly revoked from `PUBLIC, anon, authenticated`, and full access is granted only to `service_role`. Future public report sharing must use server-side allowlisted projections (`reportsRepository.getPublicReportByPublicId`).
- **Concurrency-Safe Uniqueness & Immutability**:
  - `optimization_reports` enforces non-negative monetary bounds, `optimized_monthly_cost <= current_monthly_cost`, `monthly_savings = current_monthly_cost - optimized_monthly_cost`, ISO `currency`, and a `BEFORE UPDATE` PostgreSQL trigger (plus `ImmutableRecordError` in `reportsRepository`) preventing silent overwriting of report snapshots.
  - `leads` normalizes emails via trigger + repository (`lower(btrim(email))`) and enforces uniqueness on `(report_id, lower(email))` (`23505` -> `DuplicateRecordError`).
  - `price_alert_subscriptions` normalizes emails, validates 64-character SHA-256 `unsubscribe_token_hash`, and handles nullable `report_id` uniqueness via two partial unique indexes (`WHERE report_id IS NULL` for global alerts; `WHERE report_id IS NOT NULL` for report-scoped alerts).
  - `email_deliveries` enforces unique `idempotency_key` (`23505` handling + `createIdempotent`) and persists incremented `attempt_count` and `sent_at` on delivery status updates.

### 4.6 Report Generation & Persistence (Phase 4.2)
- **Server-Side Report Generation (`src/lib/reports/report-generation.ts`)**: Reusable service accepting validated workloads, performing server-side financial recalculation via the deterministic cost engine, validating all nine workload fields and provider/model combinations, enforcing workload count (max 20), request size limits (100KB), and numeric bounds. Generates immutable pricing snapshots with registry version, applicable model prices, caching/batch pricing, applied optimization assumptions, meterline discount assumptions, pricing verification dates, official source references, and calculation engine version.
- **Database-Backed Idempotency**: Canonical workload fingerprinting (sorted SHA-256 hash of provider, model, request volumes, token counts, task type, quality requirement, cache prefix, batch eligibility) combined with pricing snapshot fingerprint and calculation engine version into a stable `idempotency_key`. Unique partial index on `optimization_reports.idempotency_key` enforces deduplication at the database level. Identical workloads + pricing + engine version produce the same idempotency key and return the existing report. Changed workloads, pricing versions, or engine versions produce different keys and create new reports. Browser refresh + retry returns the same report; concurrent identical requests return the same report without corruption.
- **Pricing Snapshot Versioning**: Deterministic canonical serialization with stable snapshot identifier compatible with database constraints. Previously saved reports remain immutable when pricing registry updates; no silent overwrite.
- **POST `/api/reports` Endpoint (`src/app/api/reports/route.ts`)**: Strict Zod request validation, server-side financial recalculation, Content-Type validation, request size limits, Upstash Redis IP-based rate limiting (10 req/min), safe duplicate-request handling, concurrent request protection, server-only Supabase integration, fail-closed behavior when security infrastructure unavailable, sanitized error responses. Optional `idempotencyKey` in request body for explicit client-side idempotency (generated from workloads + pricing + engine version in `CalculateSavingsPanel`). No credentials, stack traces, internal IDs, or private records in responses. Database-backed idempotency via unique `idempotency_key` partial index.
- **Save Report UI Integration (`src/components/optimizer/CalculateSavingsPanel.tsx`)**: Professional Save Report action after successful calculation with clear button, explanation of stored information, explicit user action before remote persistence, loading state, success confirmation, safe error messages, retry functionality, duplicate submission prevention, saved report reference with public ID and timestamp, accessible keyboard navigation, responsive mobile/desktop layout. Client-side idempotency key generation from workloads + pricing version + engine version ensures browser refresh + retry returns existing report. No login required for calculation or saving.
- **Report State Management**: Workload changes invalidate current calculation; changed workloads cannot overwrite existing saved reports; recalculation produces new result; saving identical results does not create duplicate records (returns existing report via idempotency key); failed saves preserve calculated results; page refresh preserves local workload drafts; server results are authoritative; saved report state separated from unsaved changes.
- **Public/Private Data Separation**: Enhanced `getPublicReportByPublicId` with explicit field allowlists for nested JSONB objects (`workloads`, `optimization_result`, `pricing_snapshot`). Never exposes internal database IDs, customer emails, company names, lead records, subscription records, unsubscribe token hashes, raw AI descriptions, IP addresses, API credentials, or internal security metadata. Reusable safe report response schemas prepared for future public report page.
- **Financial Correctness**: Verified baseline monthly cost, optimized monthly cost, monthly/annual savings, savings percentage, incremental optimization attribution, no double-counting, cent-level reconciliation, zero-cost edge cases, multiple workloads, database numeric limits, pricing snapshot consistency. Addressed savings percentage reconciliation gap.
- **Audit Fields**: New columns on `optimization_reports`: `idempotency_key` (unique partial index), `canonical_workload_fingerprint` (SHA-256 of sorted workload config), `pricing_snapshot_fingerprint` (SHA-256 of pricing snapshot), `calculation_engine_version` (semantic version string). Preserves full traceability of what generated each report.

### 4.2 Atomic Budget Cap, Retry Accounting & UTC Rollover
- `src/lib/security/ai-budget.ts` enforces the `$5` daily spend cap (`AI_DAILY_BUDGET_USD`) atomically in Redis via Lua `EVAL` across `budget:{YYYY-MM-DD}` (`spent`) and `budget:reservation:{YYYY-MM-DD}` (`reserved`).
- Every upstream Gemini attempt — including retries inside `extractWorkloadsAPI` — reserves its own conservative cost ceiling before calling Gemini (`checkAndReserveBudget`), preventing concurrent requests or retries from overshooting the daily cap.
- Reservation IDs embed the UTC date (`res:{YYYY-MM-DD}:...`) so requests spanning `00:00:00 UTC` reconcile idempotently against the exact UTC day reserved while the new UTC day receives a fresh cap.
- If Gemini times out or fails with uncertain upstream billing (`billingUncertain: true` without usage metadata), reservations are **never released** back to `$0`. When usage metadata is returned (including `thoughtsTokenCount` on partial/finished calls), `reconcileBudget` settles actual billed microdollars atomically and idempotently.

### 4.3 Atomic Rate Limiting & Fail-Closed Guarantees
- `src/lib/security/rate-limit.ts` uses an single atomic Lua `EVAL` (`INCR` + `PEXPIRE` on counter `1` + `PTTL`) so rate windows are enforced consistently under concurrency.
- `src/lib/security/client-ip.ts` ignores client-spoofable forwarded headers (`X-Forwarded-For`, `CF-Connecting-IP`, `X-Real-IP`) unless running on Vercel (`VERCEL=1` via `x-vercel-forwarded-for`) or explicitly enabled via `TRUST_PROXY_HEADERS=true`, hashing client buckets with SHA-256.
- Both Redis readiness (`isRedisAvailable`), rate limiting, and budget checks **fail closed** when Redis is unconfigured, unreachable, or returns errors (`HTTP 503` with manual-entry fallback).

### 4.4 Deterministic Cost Engine & Exact Cent Reconciliation
- `src/lib/cost-engine/optimizer.ts` computes intermediate values in full floating-point precision, applies model substitution, non-overlapping batch processing, verified prompt caching (explicit `minCacheablePrefixTokens` check, `cache-write-required` write fees, `cacheStoragePricePerMillionPerHour` exclusion, and `longContextThresholdTokens` tier resolution), and the separate 20% Meterline committed discount (`batchAndCachingCombinable: false` disables simultaneous batch+caching stacking on Groq).
- Active alternative recommendations filter strictly for `availabilityStatus === "active"`, `verificationStatus === "verified"`, `supportedTaskTypes` task suitability, quality floor compatibility, and context/output capacity.
- Displayed monthly savings and incremental breakdown attribution use largest-remainder integer-cent allocation (`allocateCentsExactly`) so `modelSubstitution + promptCaching + batchProcessing + meterlineDiscount` reconciles to exact displayed `monthlySavings` with zero one-cent rounding drift.

### 4.7 Performance & Accessibility Hardening (Phase 5)
- `OptimizerWorkspace.tsx` defers `AIWorkloadIntake` via `next/dynamic` (`ssr: false`) and uses `isHydratedRef`/`workloadsRef` so empty-storage visits avoid extra mount re-renders; `CalculateSavingsPanel.tsx` dynamically imports post-calculation modules (`ResultsDashboard`, `LeadCaptureForm`, `PriceAlertForm`, `ShareReportActions`, and `optimizePortfolio`), raising mobile Lighthouse scores on `/optimizer` to 97 Performance / 100 Accessibility / 96 Best Practices.
- `next.config.js` includes `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `src/styles/globals.css` adds `@media (prefers-reduced-motion: reduce)`.
