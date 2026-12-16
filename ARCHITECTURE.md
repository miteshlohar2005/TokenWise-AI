# ARCHITECTURE.md — System Architecture

## 1. High-Level Architecture

```
Browser Client (Next.js App Router)
├── /                Landing page (static SSR)
└── /optimizer       Interactive AI Cost Optimization Workspace
      ├── Manual Entry (React Hook Form + registry-synced Zod)
      ├── Describe with AI (AIWorkloadIntake -> editable review -> user confirmation)
      ├── Configured Workloads + versioned localStorage draft persistence
      └── CalculateSavingsPanel -> Deterministic Cost Engine -> ResultsDashboard

Server Route Handler (Next.js App Router API)
└── POST / PUT /api/ai/extract-workloads
      ├── Request validation (100KB max, application/json, 1..4000 char description)
      ├── Redis readiness fail-closed gate (isRedisAvailable)
      ├── Spoof-resistant IP resolution (getClientIP) + atomic Lua rate limiter (checkRateLimit)
      └── Per-attempt atomic $5/day budget reservation (checkAndReserveBudget)
            └── @google/genai structured JSON call -> Zod normalization -> reconcileBudget
```

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 16.5 (App Router + Turbopack) | Full-stack React framework & server API route handler |
| **Language** | TypeScript (`strict: true`) | End-to-end static type safety |
| **Styling** | Tailwind CSS v4 (`@theme`) | Utility-first CSS & design tokens |
| **Components** | Custom UI primitives + Lucide React | Accessible UI components + icons |
| **Forms** | React Hook Form + Zod | Form validation synchronized with `pricingRegistry` |
| **AI Extraction** | `@google/genai` (server-side only) | Optional structured JSON extraction for natural-language workload descriptions |
| **Rate Limit & Budget** | Upstash Redis REST / `ioredis` adapter with Lua `EVAL` | Atomic sliding/fixed-window rate limiting and `$5`/UTC-day spend enforcement |
| **Testing** | Vitest + `jsdom` | Deterministic unit, integration, and security regression tests |
| **Persistence** | `localStorage` | Client-side workload draft persistence (`tokenwise-ai:workload-draft:v1`) |

## 3. Directory Structure

```
TokenWise AI/
├── src/
│   ├── app/
│   │   ├── layout.tsx                        # Root layout
│   │   ├── page.tsx                          # Landing page
│   │   ├── optimizer/page.tsx                # Canonical optimizer workspace
│   │   ├── costs/form/page.tsx               # Redirects to /optimizer
│   │   └── api/ai/extract-workloads/route.ts # Server-side AI extraction route
│   ├── components/
│   │   ├── ui/                               # Button, FormField, SectionHeading
│   │   ├── layout/                           # Navbar, Footer
│   │   ├── landing/                          # HeroPreview, FeatureCard, ProviderList, FAQAccordion
│   │   ├── optimizer/                        # OptimizerWorkspace, AIWorkloadIntake, WorkloadCard, CalculateSavingsPanel
│   │   └── results/                          # ResultsDashboard, CostSummary, SavingsBreakdown, SavingsChart, WorkloadResults, ModelRecommendations, AssumptionsPanel, BusinessCTA
│   ├── forms/
│   │   └── cost-form.schema.ts               # Zod schema synchronized with pricingRegistry
│   ├── lib/
│   │   ├── ai/                               # prompts.ts, extraction-schema.ts, gemini.ts, extract-workloads.ts, types.ts
│   │   ├── cost-engine/                      # optimizer.ts, types.ts, baseline.ts, index.ts
│   │   ├── pricing/                          # Canonical verified pricing registry & types
│   │   ├── security/                         # redis.ts, rate-limit.ts, ai-budget.ts, client-ip.ts, types.ts
│   │   ├── storage.ts                        # Versioned localStorage persistence
│   │   └── utils.ts                          # Compact formatting & label helpers
│   └── styles/
│       └── globals.css                       # Tailwind CSS v4 @theme globals
├── __tests__/
│   ├── ai/                                   # Gemini finish/error handling & schema normalization tests
│   ├── components/                           # Workspace, CalculateSavings, and AIWorkloadIntake UI integration tests
│   ├── cost-engine/                          # Cost engine, caching regression, and rounding tests
│   ├── forms/                                # Form validation tests
│   ├── lib/                                  # Storage persistence tests
│   ├── pricing/                              # Registry & schema consistency tests
│   └── security/                             # Atomic budget, retry, UTC rollover, Redis fail-closed & rate-limit tests
└── .env.example                              # Environment variable documentation (no secrets)
```

## 4. Key Architecture & Security Decisions

### 4.1 Strict Client / Server Isolation
- All Gemini credentials (`GEMINI_API_KEY`), Redis credentials (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), budget accounting, and rate limiting execute strictly inside server-side modules and `/api/ai/extract-workloads`.
- Manual workload editing and `optimizePortfolio` execute deterministically without exposing server secrets or requiring AI credentials.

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
- `src/lib/cost-engine/optimizer.ts` computes intermediate values in full floating-point precision, applies model substitution, non-overlapping batch processing, prompt caching (`>= 1,024` prefix tokens/req, verified cache read, and known write rates), and the separate 20% Meterline committed discount.
- Displayed monthly savings and incremental breakdown attribution use largest-remainder integer-cent allocation (`allocateCentsExactly`) so `modelSubstitution + promptCaching + batchProcessing + meterlineDiscount` reconciles to exact displayed `monthlySavings` with zero one-cent rounding drift.
