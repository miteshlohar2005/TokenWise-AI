<div align="center">

<h1>TokenWise AI</h1>
<p><strong>Intelligent LLM Cost Optimization Platform</strong></p>

<p>
TokenWise AI helps engineering teams model AI infrastructure usage, combine plain-English workload extraction with deterministic financial calculations, and uncover concrete cost reductions without exposing API keys or requiring user logins. Built with Next.js 16, TypeScript, Supabase, Upstash Redis, Google Gemini, and Resend.
</p>

<p>
  <a href="https://tokenwise-ai-phi.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Demo-tokenwise--ai--phi.vercel.app-1d4ed8?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo — TokenWise AI on Vercel" />
  </a>
</p>

<p>
  <a href="https://github.com/miteshlohar2005/TokenWise-AI/actions/workflows/ci.yml">
    <img src="https://github.com/miteshlohar2005/TokenWise-AI/actions/workflows/ci.yml/badge.svg" alt="CI Workflow Status" />
  </a>
  <img src="https://img.shields.io/badge/Vercel-Deployed-15803d?logo=vercel&logoColor=white" alt="Deployed on Vercel" />
  <img src="https://img.shields.io/badge/Next.js-16.5-1d4ed8?logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
  <img src="https://img.shields.io/badge/React-19-0f172a?logo=react&logoColor=61dafb" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7_Strict-1e40af?logo=typescript&logoColor=white" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0284c7?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_RLS-15803d?logo=supabase&logoColor=white" alt="Supabase PostgreSQL" />
  <img src="https://img.shields.io/badge/Upstash-Redis_Lua-dc2626?logo=redis&logoColor=white" alt="Upstash Redis" />
  <img src="https://img.shields.io/badge/Vitest-244_Passing-15803d?logo=vitest&logoColor=white" alt="Vitest 244 Passing Tests" />
</p>

<p>
  <a href="https://tokenwise-ai-phi.vercel.app/">Live App</a> &middot;
  <a href="#product-screenshots">Screenshots</a> &middot;
  <a href="#system-architecture">Architecture</a> &middot;
  <a href="#cost-optimization-pipeline">Cost Pipeline</a> &middot;
  <a href="#installation-and-setup">Quick Start</a> &middot;
  <a href="#api-reference">API Reference</a> &middot;
  <a href="#required-credex-documentation">Credex Docs</a>
</p>

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Product Screenshots](#product-screenshots)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [AI Workload Extraction Sequence](#ai-workload-extraction-sequence)
- [Cost Optimization Pipeline](#cost-optimization-pipeline)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Security and Privacy](#security-and-privacy)
- [Testing and Performance](#testing-and-performance)
- [Engineering Trade-offs](#engineering-trade-offs)
- [Deployment](#deployment)
- [Required Credex Documentation](#required-credex-documentation)
- [Current Limitations](#current-limitations)
- [Author](#author)

---

## Project Overview

Production AI applications routinely accumulate avoidable spend as teams default to frontier flagship models for classification, extraction, support chat, or summarization prompts. Comparing provider rate cards manually across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI is error-prone because true unit economics depend on prefix caching thresholds, cache-write surcharges, non-stackable batch discounts, long-context tiers, and model-to-task suitability.

TokenWise AI solves this for backend engineers, DevOps teams, technical founders, and engineering leaders by strictly separating **AI-assisted parameter extraction** from **deterministic financial computation**:

- **Zero API-Key Exposure & No Mandatory Login**: Teams model workloads directly in the browser without connecting production LLM API keys or creating accounts.
- **Deterministic Financial Engine**: An auditable TypeScript engine computes costs strictly against verified registry snapshots (`19` active verified models + `17` archived historical models) with cent-exact attribution and zero LLM math hallucination.
- **Optional Plain-English Intake**: Google Gemini (`@google/genai`) parses natural-language descriptions into an editable draft with `Provided`, `Inferred`, and `Missing` indicators, protected by distributed Redis rate limiting and a `$5/UTC-day` atomic spend cap.

---

## Product Screenshots

> **Notice:** Financial metrics and projections displayed in the screenshots below are **illustrative estimates** derived from sample workload parameters and verified rate snapshots, not guaranteed savings.

### Landing Page

<p align="center">
  <img src="docs/screenshots/homepage.png" alt="TokenWise AI landing page displaying two-column hero, navigation links, and illustrative optimization preview" width="860" />
</p>
<p align="center"><em>Landing page introducing the no-login value proposition, provider navigation, primary optimizer CTA, and clearly labeled illustrative savings preview.</em></p>

### Workload Configuration

<p align="center">
  <img src="docs/screenshots/optimizer-workspace.png" alt="TokenWise AI optimizer workspace with grouped nine-field workload editor, AI extraction toggle, and local draft status" width="860" />
</p>
<p align="center"><em>Multi-workload configuration workspace combining Manual Entry (9 validated fields across 4 groups), Describe with AI intake mode, and local browser draft persistence.</em></p>

### Cost Optimization Dashboard

<p align="center">
  <img src="docs/screenshots/optimization-results.png" alt="TokenWise AI optimization dashboard showing monthly and annual savings, lever attribution chart, and model recommendations" width="860" />
</p>
<p align="center"><em>Deterministic results dashboard displaying monthly and annual cost comparisons, incremental optimization lever attribution, alternative models, and calculation assumptions.</em></p>

### Lead Capture and Price Alerts

<p align="center">
  <img src="docs/screenshots/lead-capture.png" alt="TokenWise AI optional email report delivery, explicit consent checkboxes, and price alert signup section" width="860" />
</p>
<p align="center"><em>Optional post-results report delivery, explicit consent checkboxes, anonymous report sharing controls, and privacy-scoped price alert subscription.</em></p>

---

## Key Features

- **Multi-Provider Workload Configuration**: Structured 9-field Zod-validated form supporting `openai`, `anthropic`, `google-gemini`, `mistral`, `deepseek`, `groq`, and `together`.
- **AI-Powered Plain-English Extraction**: Converts natural-language infrastructure descriptions (`1–4,000` chars) into structured workload drafts via `@google/genai`.
- **Editable Extraction Review**: Surfaces explicit `Provided`, `Inferred`, and `Missing` badges per field and warns on unsupported/historical model names without silent substitution.
- **Manual Input Fallback**: Manual configuration and deterministic cost optimization run seamlessly offline or when Gemini/Redis credentials are unavailable (`HTTP 503` fail-closed fallback).
- **Browser Draft Persistence**: Versioned `localStorage` drafts (`tokenwise-ai:workload-draft:v1`) restore across page reloads with corrupted-JSON fallback and confirmed workspace reset.
- **Deterministic Cost Calculation**: Exact token pricing across `19` active verified models (`2026-12-18`), supporting OpenAI `>272k` and Claude Haiku `5.5 >100k` long-context tiers.
- **Quality-Aware Recommendations**: Suggests up to 3 lower-cost verified active alternatives matching task compatibility (`chat`, `classification`, `summarisation`, `code-generation`, `rag`, `agentic`), context window, `maxOutputTokens`, and quality floor (`frontier`, `good-enough`, `cheapest`).
- **Model Substitution & 80/20 Routing**: Applies full substitution for straightforward tasks or `20% flagship / 80% mid-tier` routing on complex `good-enough` workloads (`code-generation`, `rag`, `agentic`).
- **Provider-Specific Prompt Caching**: Enforces per-model `minCacheablePrefixTokens` (`4,096` Gemini implicit, `64` Mistral Large 4, `1,024` elsewhere), 5-minute Anthropic `cachedWritePricePerMillion`, and hourly storage-fee skips.
- **Batch Processing & Mutual Exclusion**: Applies verified Batch API pricing (`50%` discounts where documented) and prevents illegal stacking where caching and batch are mutually exclusive (`batchAndCachingCombinable: false` on Groq).
- **Illustrative Meterline Discount**: Models a clearly labeled illustrative 20% committed-spend discount separate from pre-Meterline infrastructure savings.
- **Monthly, Annual & Cent-Exact Attribution**: Computes monthly/annual baseline and optimized totals with largest-remainder integer-cent allocation (`allocateCentsExactly`) eliminating rounding discrepancies.
- **Secure Report Persistence**: Signed `HttpOnly` anonymous sessions (`tokenwise_sid`), canonical SHA-256 fingerprints, and database-enforced idempotent snapshots (`POST /api/reports`).
- **Explicit Public Report Sharing**: Reports remain private until explicit owner consent (`POST /api/reports/[publicId]/publish`), serving allowlisted views at `/reports/[publicId]` and `404` for unpublished IDs.
- **Real Multi-Page PDF Export**: Binary `application/pdf` reports rendered via `pdf-lib` (`GET /api/reports/[publicId]/pdf`) with financial summaries, sources, assumptions, limitations, and page numbers.
- **Dynamic Open Graph Previews**: Server-generated `1200x630` PNG images (`next/og` `ImageResponse`) and dynamic metadata via `NEXT_PUBLIC_APP_URL` for published reports.
- **Transactional Email & Lead Capture**: Session-verified lead capture (`POST /api/leads`) with rate limits, PostgreSQL deduplication, idempotent delivery reservations, and HTML-escaped Resend summaries.
- **Consent-Based Price Alerts & Safe Unsubscribe**: Email alert storage with SHA-256 token hashes and non-mutating `GET` + confirmation `POST` unsubscribe endpoints (`/api/price-alerts/unsubscribe`, `/unsubscribe`). *(Automated scheduled price monitoring is not yet active; subscriptions are stored for future monitoring activation.)*
- **No-Login Experience**: All calculations, report persistence, PDF downloads, and optional sharing operate without account creation or password storage.

---

## System Architecture

TokenWise AI strictly separates client-side preview calculations from server-authoritative persistence, AI extraction, and privileged database access. Gemini never accesses pricing calculations or database rows.

```mermaid
flowchart TB
  subgraph ClientLayer["Client Layer (Browser)"]
    Browser["User Browser (375px - 1440px)"]
    AppRouter["Next.js 16 App Router Pages"]
    ManualUI["OptimizerWorkspace (Manual 9-Field Editor)"]
    AIIntakeUI["AIWorkloadIntake (Dynamic Split + Editable Review)"]
    CalcPanel["CalculateSavingsPanel (Client Preview Orchestrator)"]
    ResultsUI["ResultsDashboard, Charts, Share & Lead/Alert Forms"]
    DraftStore["localStorage (tokenwise-ai:workload-draft:v1)"]
  end

  subgraph AppLayer["Application Layer (Next.js Server Route Handlers)"]
    ExtractAPI["POST /api/ai/extract-workloads"]
    ReportsAPI["POST /api/reports (Server Recalculation + Idempotency)"]
    PublishAPI["POST /api/reports/[publicId]/publish (Owner Consent)"]
    PublicAPI["GET /api/reports/[publicId] (Allowlisted Read)"]
    PdfAPI["GET /api/reports/[publicId]/pdf (Owner or Published)"]
    LeadsAPI["POST /api/leads (Owner Check + Deduplication)"]
    AlertsAPI["POST /api/price-alerts & GET/POST /unsubscribe"]
    SecurityGuard["Session HMAC Cookie + Zod Validation + Redis Rate Limit"]
  end

  subgraph AILayer["AI Extraction Layer (Server-Only Parameter Parsing)"]
    GeminiSDK["@google/genai Structured JSON Call"]
    GeminiSchema["Server Zod Normalization & Alias Mapping"]
  end

  subgraph FinancialLayer["Financial Intelligence Layer (Deterministic TypeScript)"]
    Registry["Versioned Pricing Registry (19 Active / 17 Historical)"]
    Engine["optimizer.ts (Baseline, Suitability, Routing, Cache, Batch, Meterline)"]
    Ledger["allocateCentsExactly (Zero-Drift Cent Reconciliation)"]
  end

  subgraph InfraLayer["Infrastructure Layer"]
    Supabase["Supabase PostgreSQL (server-only + Default-Deny RLS)"]
    Redis["Upstash Redis (Lua EVAL Rate Limits & $5/day Budget)"]
    Resend["Resend API (HTML/Text Transactional Email)"]
    PdfGen["pdf-lib Binary PDF Generator"]
    OGGen["next/og 1200x630 PNG ImageResponse"]
  end

  subgraph DeployLayer["Deployment and CI"]
    GHActions["GitHub Actions (ci.yml: lint, typecheck, test, build)"]
    Vercel["Vercel Deployment Target"]
  end

  Browser --> AppRouter
  AppRouter --> ManualUI
  AppRouter --> AIIntakeUI
  ManualUI --> DraftStore
  ManualUI --> CalcPanel
  AIIntakeUI -->|"1. Natural-language prompt"| ExtractAPI
  AIIntakeUI -->|"Confirmed editable draft"| ManualUI
  CalcPanel -->|"Local preview calculation"| Engine
  CalcPanel --> ResultsUI
  CalcPanel -->|"Save workloads only (never client totals)"| ReportsAPI

  ExtractAPI --> SecurityGuard
  ReportsAPI --> SecurityGuard
  PublishAPI --> SecurityGuard
  PdfAPI --> SecurityGuard
  LeadsAPI --> SecurityGuard
  AlertsAPI --> SecurityGuard

  SecurityGuard -->|"Lua rate limit & budget check"| Redis
  ExtractAPI --> GeminiSDK --> GeminiSchema
  GeminiSchema -->|"Editable JSON response"| AIIntakeUI

  ReportsAPI -->|"Server-authoritative recalculation"| Engine
  Engine --> Registry
  Engine --> Ledger
  ReportsAPI -->|"Immutable snapshot write"| Supabase
  PublishAPI --> Supabase
  PublicAPI --> Supabase
  PdfAPI --> Supabase
  PdfAPI --> PdfGen
  LeadsAPI --> Supabase
  LeadsAPI --> Resend
  AlertsAPI --> Supabase
  AppRouter --> OGGen

  GHActions -.->|"CI gate on main"| Vercel
```

---

## AI Workload Extraction Sequence

Every plain-English extraction request enforces Zod input bounds, distributed Redis rate limiting, and per-attempt atomic `$5/UTC-day` budget reservation before calling Gemini. Returned fields require explicit human confirmation before entering the portfolio.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant UI as AIWorkloadIntake & OptimizerWorkspace
  participant API as POST /api/ai/extract-workloads
  participant Redis as Upstash Redis (Lua EVAL)
  participant Gemini as Google Gemini API
  participant Engine as Deterministic Cost Engine

  User->>UI: Enter plain-English workload description
  UI->>API: POST { description }
  API->>API: Validate Content-Type, size & Zod string (1..4000 chars)

  alt Validation fails
    API-->>UI: 400 Bad Request (validation details)
  else Valid request
    API->>Redis: Check rate limit via atomic Lua EVAL (client IP hash)
    alt Redis unavailable or rate limit exceeded
      Redis-->>API: Error / Denied
      API-->>UI: 503 Unavailable / 429 Rate Limited (Manual fallback active)
    else Rate limit passed
      API->>Redis: Check & reserve conservative ceiling in daily $5 UTC budget
      alt Daily budget exhausted
        Redis-->>API: Budget limit reached
        API-->>UI: 429 Budget Cap Reached (Manual fallback active)
      else Budget reserved
        API->>Gemini: generateContent (structured JSON schema subset, no math)
        alt Timeout, 400/5xx error, or invalid JSON/SAFETY finish
          Gemini-->>API: Error / Incomplete usageMetadata
          API->>Redis: Settle billed tokens or hold reservation if billing uncertain
          API-->>UI: 502 / 504 Sanitized fallback error
          UI-->>User: Preserve description & suggest Manual Entry tab
        else Valid JSON payload
          Gemini-->>API: Extracted JSON + usageMetadata (incl. thoughtsTokenCount)
          API->>Redis: Reconcile exact microdollar spend idempotently
          API->>API: Independent Zod normalization & alias mapping (unsupported models preserved)
          API-->>UI: 200 OK { workloads[] + Provided/Inferred/Missing flags }
          UI-->>User: Render editable workload review cards
          User->>UI: Review/edit values & click "Confirm and Add Workloads"
          UI->>Engine: Calculate deterministic savings only after explicit user action
          Engine-->>UI: Verified cost breakdown & recommendations
        end
      end
    end
  end
```

---

## Cost Optimization Pipeline

[`src/lib/cost-engine/optimizer.ts`](./src/lib/cost-engine/optimizer.ts) evaluates every validated workload in strict sequence so optimization discounts never double-count:

```mermaid
flowchart LR
  Input["Workload Configuration (9 Fields)"] --> Validate["Zod Schema & Context/MaxOutput Validation"]
  Validate --> Reg["Versioned Pricing Registry (pricingRegistry.getModel)"]
  Reg --> Base["Baseline Monthly & Annual Cost (Request Tier & Input/Output Tokens)"]
  Base --> Filter["Quality Floor & Task Suitability Filter (active + verified models only)"]
  Filter --> Route["Model Substitution or 80/20 Routing (good-enough complex tasks)"]
  Route --> StackCheck{"Compatible Caching & Batch Check"}
  StackCheck -->|"Stackable (OpenAI, Anthropic, Gemini)"| CacheBatch["Apply Non-Overlapping Batch API & Prefix Caching (5m Write / Min Prefix Check)"]
  StackCheck -->|"Exclusive (Groq)"| BestSingle["Select Larger Single Verified Discount (Caching OR Batch)"]
  CacheBatch --> Meterline["Illustrative 20% Meterline Discount"]
  BestSingle --> Meterline
  Meterline --> Reconcile["Integer-Cent Allocation (allocateCentsExactly)"]
  Reconcile --> Dash["ResultsDashboard (Costs, Attribution, Alternatives, Skipped Reasons)"]
```

### Financial Calculation Mechanics

- **Token & Request-Length Pricing**: Computes monthly baseline spend from `(monthlyRequests * averageInputTokens / 1M * inputRate) + (monthlyRequests * averageOutputTokens / 1M * outputRate)` after resolving tiered rates (`>272k` OpenAI GPT-6 prompts, `>100k` Claude Haiku 5.5 prompts).
- **Double-Counting Prevention**: Model substitution and `80/20` routing determine the target model(s) first. Subsequent discounts operate strictly on the target model's non-overlapping token fractions: unbatched eligible requests (`100% - batch%`) evaluate prompt caching when `repeatedInputPrefix` meets `minCacheablePrefixTokens` (`4,096` for Gemini implicit caching, `64` for Mistral Large 4, `1,024` elsewhere), caching skips models with unmodeled hourly storage fees, and Groq (`batchAndCachingCombinable: false`) picks strictly the higher net discount.
- **Meterline & Attribution Reconciliation**: The illustrative 20% Meterline discount applies to `optimizedMonthlyCostBeforeMeterline`. Intermediate math stays unrounded in floating point until largest-remainder integer-cent allocation (`allocateCentsExactly`) reconciles `modelSubstitution + promptCaching + batchProcessing + meterlineDiscount === monthlySavings` cleanly to the cent.
- **Estimates Disclosure**: Modeled outputs depend on submitted traffic ratios, verified snapshots as of `2026-12-18`, assumed 50% cache hits where not overridden, and illustrative Meterline assumptions—results are financial estimates, not billing guarantees.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend Framework | Next.js `16.5.2` (App Router + Turbopack) | SSR/static routing, API handlers, dynamic imports, metadata & OG routes |
| UI Runtime & Icons | React `19.3.1`, Lucide React `1.92.0` | Accessible client workspaces, interactive controls, consistent vector icons |
| Styling | Tailwind CSS `4.3.5` (`@tailwindcss/postcss`) | `@theme` design tokens, responsive utility layout, reduced-motion CSS |
| Forms & Validation | React Hook Form `7.93.0`, Zod `4.6.7`, `@hookform/resolvers` | 9-field schema validation shared between UI, storage, AI intake, and APIs |
| AI Extraction | `@google/genai` `3.10.0` | Server-side structured JSON workload extraction |
| Database | `@supabase/supabase-js` `2.120.1`, `server-only` `0.0.1` | Server-only Postgres repositories enforcing strict default-deny RLS |
| Rate Limit & Spend Cap | Upstash Redis REST / `ioredis` `5.4.0` | Atomic Lua `EVAL` IP/recipient/report rate limiting & `$5/day` AI spend cap |
| Email, PDF & IDs | `resend` `6.48.0`, `pdf-lib` `1.17.1`, `uuid` `14.0.3` | HTML/text transactional email, multi-page PDF binary export, UUID generation |
| Testing & Linting | Vitest `5.1.2`, `@vitest/coverage-v8`, `jsdom`, ESLint `10.17.0`, TypeScript `5.7.2` | 244 deterministic unit, security, engine, DB mock, and UI integration tests |
| CI & Deployment | GitHub Actions (`.github/workflows/ci.yml`), Vercel Target | Automated lint, typecheck, test, build gates and target production host |

---

## Project Structure

```text
TokenWise AI/
├── .github/workflows/ci.yml                      # CI pipeline (lint, typecheck, test, build)
├── .env.example                                  # Environment variable template (no real secrets)
├── docs/screenshots/                             # Product screenshots (homepage, workspace, results, lead capture)
├── src/
│   ├── app/
│   │   ├── layout.tsx & page.tsx                 # Root layout and Landing page
│   │   ├── optimizer/page.tsx                    # Canonical workload optimization workspace
│   │   ├── reports/[publicId]/
│   │   │   ├── page.tsx                          # Published report view + dynamic metadata
│   │   │   └── opengraph-image.tsx               # Dynamic 1200x630 PNG OG generator
│   │   ├── unsubscribe/page.tsx                  # Explicit confirmation price-alert unsubscribe page
│   │   ├── costs/form/page.tsx                   # Legacy route redirecting to /optimizer
│   │   └── api/
│   │       ├── ai/extract-workloads/route.ts     # POST structured AI extraction
│   │       ├── reports/route.ts                  # POST session-scoped idempotent report save
│   │       ├── reports/[publicId]/route.ts       # GET allowlisted published report JSON
│   │       ├── reports/[publicId]/publish/route.ts # POST owner-consented publication
│   │       ├── reports/[publicId]/pdf/route.ts   # GET pdf-lib binary PDF report
│   │       ├── leads/route.ts                    # POST lead capture + Resend email delivery
│   │       ├── price-alerts/route.ts             # POST subscription signup
│   │       └── price-alerts/unsubscribe/route.ts # Non-mutating GET + idempotent POST unsubscribe
│   ├── components/                               # ui/, layout/, landing/, optimizer/, results/, reports/, alerts/
│   ├── forms/cost-form.schema.ts                 # Canonical Zod form schema & providerModels
│   ├── lib/
│   │   ├── ai/                                   # prompts.ts, extraction-schema.ts, gemini.ts, extract-workloads.ts
│   │   ├── alerts/price-alert-service.ts         # SHA-256 unsubscribe tokens & snapshot diffs
│   │   ├── cost-engine/                          # optimizer.ts, baseline.ts, types.ts, index.ts
│   │   ├── pricing/                              # registry.ts (19 active + 17 historical), types.ts
│   │   ├── reports/                              # report-generation.ts, public-report-service.ts, pdf-generator.ts
│   │   ├── repositories/                         # Server-only reports, leads, alerts & delivery repos
│   │   ├── security/                             # redis.ts, rate-limit.ts, ai-budget.ts, client-ip.ts, session.ts, canonical-serializer.ts, operation-ids.ts
│   │   ├── email-service.ts                      # Resend email builder with HTML escaping
│   │   ├── supabase-client.ts & supabase-types.ts # Server-only Supabase client & schemas
│   │   ├── storage.ts & utils.ts                 # localStorage draft persistence & formatters
│   └── styles/globals.css                        # Tailwind CSS v4 @theme & reduced-motion CSS
├── supabase/migrations/                          # Ordered SQL migrations 001..006 (RLS & constraints)
├── __tests__/                                    # 31 Vitest suites (244 tests across ai, alerts, api, components, cost-engine, forms, lib, pricing, reports, security, supabase)
└── *.md                                          # 14 required Credex root docs + supporting engineering docs
```

---

## Installation and Setup

### Prerequisites

- Node.js `>= 20.x`
- npm (`--legacy-peer-deps` aligns local `npm ci` with `.github/workflows/ci.yml` while optional `@testing-library/dom` is omitted)

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/miteshlohar2005/TokenWise-AI.git
cd TokenWise-AI
npm ci --legacy-peer-deps
```

### 2. Configure Local Environment

**Linux / macOS:**

```bash
cp .env.example .env.local
```

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env.local
```

Populate only the integrations needed locally in `.env.local` (never commit `.env.local`; manual workload configuration and deterministic optimization work offline without external API keys).

### 3. Supabase Database Migrations

Ordered SQL definitions live in [`supabase/migrations/`](./supabase/migrations):
- `20240101_001_create_optimization_reports.sql` through `004`: Live-verified against the remote Supabase project (`2026-12-17`).
- `20240101_005_add_report_idempotency.sql` & `20240101_006_subscription_delete_safety.sql`: Reported applied by the developer; read-only verification against your target PostgreSQL schema is recommended on new environments rather than blindly reapplying migrations against existing data.

### 4. Start Development or Production Server

```bash
# Development server (http://localhost:3000)
npm run dev

# Production build & local production server
npm run build
npm start
```

---

## Environment Variables

All names match [`.env.example`](./.env.example) and verified `process.env` reads across `src/`:

| Variable Name | Purpose | Required / Optional | Scope |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project HTTPS endpoint | Required for DB routes | Public URL |
| `SUPABASE_SECRET_KEY` | Privileged Supabase secret key (no anon fallback) | Required for DB routes | Server-only |
| `GEMINI_API_KEY` | Google Gemini API key for `@google/genai` | Optional (AI intake) | Server-only |
| `GEMINI_MODEL` | Active Gemini extraction model identifier | Optional (AI intake) | Server-only |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST URL for rate limits & budget | Required for AI/lead/report routes | Server-only |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST auth token | Required for AI/lead/report routes | Server-only |
| `SESSION_SECRET` | HMAC-SHA256 signing secret (`>= 16` chars recommended) | Required in production | Server-only |
| `NEXT_PUBLIC_APP_URL` / `APP_BASE_URL` | Canonical origin for metadata, OG images & emails | Required in production | Public / Server |
| `RESEND_API_KEY` | Resend transactional email API key | Optional (email delivery) | Server-only |
| `RESEND_FROM_EMAIL` | Verified sender email address | Required when sending emails | Server-only |
| `RESEND_REPLY_TO_EMAIL` | Reply-to address for optimization emails | Optional | Server-only |
| `NEXT_PUBLIC_METERLINE_BOOKING_URL` | Booking destination when savings exceed `$1,000/mo` | Optional | Public |
| `AI_DAILY_BUDGET_USD` / `LLM_DAILY_SPEND_CAP_USD` | Daily AI extraction spend cap (default `$5`) | Optional (defaults set) | Server-only |
| `AI_MAX_INPUT_CHARS` / `AI_MAX_OUTPUT_TOKENS` | AI input char limit (`4000`) & token ceiling (`2048`) | Optional | Server-only |
| `AI_REQUEST_TIMEOUT_MS` | Upstream Gemini request timeout (`25000` ms) | Optional | Server-only |
| `AI_RATE_LIMIT_REQUESTS` / `AI_RATE_LIMIT_WINDOW_SECONDS` | Per-window AI request quota (`5` per `60` s) | Optional | Server-only |
| `TRUST_PROXY_HEADERS` / `RATE_LIMIT_SALT` | Trusted proxy opt-in (`false`; `VERCEL=1` uses `x-vercel-forwarded-for`) & SHA-256 IP bucket salt | Optional | Server-only |

---

## API Reference

Verified directly against handlers in [`src/app/api/`](./src/app/api):

| Method | Route | Purpose | Auth / Access & Rate Protections |
|---|---|---|---|
| `POST` | `/api/ai/extract-workloads` | Extracts structured workloads from plain English | Public; Zod limits, atomic Redis IP rate limit & `$5/UTC-day` budget reservation |
| `POST` | `/api/reports` | Server-authoritative recalculation & immutable save | Issues/uses signed `HttpOnly` `tokenwise_sid`, Redis IP limit (`10/min`), idempotent `409` guard |
| `GET` | `/api/reports/[publicId]` | Returns allowlisted public report JSON | Public only if explicitly published; returns `404` for private/invalid IDs |
| `POST` | `/api/reports/[publicId]/publish` | Explicitly publishes a saved report | Requires owning `tokenwise_sid` session (`401`/`403` otherwise) |
| `GET` | `/api/reports/[publicId]/pdf` | Streams multi-page binary PDF via `pdf-lib` | Allowed for owning `tokenwise_sid` session or when report is published (`404` otherwise) |
| `POST` | `/api/leads` | Saves report-scoped lead & triggers Resend email | Requires owning `tokenwise_sid` session, Redis IP/email/report limits, idempotent email reservation |
| `POST` | `/api/price-alerts` | Registers consent-based price alert subscription | Public; explicit consent required, Redis limits, stores SHA-256 token hash only |
| `GET` | `/api/price-alerts/unsubscribe` | Non-mutating token validity hint for UI | Public; performs zero database mutation |
| `POST` | `/api/price-alerts/unsubscribe` | Confirms and applies idempotent unsubscription | Requires valid token matched via SHA-256 hash |

---

## Security and Privacy

### Implemented Protections (Codebase & Automated Unit/Route Coverage)
- **Strict Server-Only Credentials**: `server-only` guards in `supabase-client.ts` and repositories prevent client-bundle imports; `.env.local` is ignored (`git check-ignore`) and untracked; HTTP response headers enforce CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Database Row-Level Security & Constraints**: RLS enabled across all 4 tables with privileges revoked from `PUBLIC`, `anon`, and `authenticated` (`service_role` only); database triggers block snapshot overwrites and enforce monetary reconciliation and email normalization.
- **Session Ownership & Explicit Publication Consent**: Signed HMAC-SHA256 `HttpOnly` `tokenwise_sid` cookies prevent cross-session publication (`403`) or lead submission (`403`), while nested Zod projections (`publicOptimizationReportSchema`) strip emails, company names, internal DB IDs, session hashes, and raw AI text from public outputs.
- **Distributed Rate Limiting, Idempotency & Budget Protection**: Atomic Lua `EVAL` enforces IP, email, and report rate limits (`HTTP 503` fail-closed on Redis outage), SHA-256 idempotency prevents duplicate reports (`409` on payload conflict) and duplicate emails, and `$5/UTC-day` Gemini reservations account for retries, `thoughtsTokenCount`, UTC rollover, and uncertain billing.
- **Safe Logging & XSS Escaping**: HTML email fields are escaped before Resend submission; server diagnostics avoid logging API keys, tokens, or raw prompts.

### Verification Boundary
- **Automated Tests**: Covered by `security/ai-budget-and-rate-limit.test.ts`, `security/session-ownership.test.ts`, `supabase/*.test.ts`, `api/*.test.ts`, `reports/public-reports-pdf-og.test.ts`, and `lib/email-service.test.ts`.
- **Live Infrastructure**: Live Gemini extraction, Redis limits/budget, and Supabase migrations `001`–`004` were verified locally against development credentials prior to Phase 5; live custom-domain email delivery via Resend and remote confirmation of migrations `005`–`006` remain pending external verification.

---

## Testing and Performance

### Verification Commands & Measured Results (`2026-12-18`)

```bash
npm run lint        # ESLint (--max-warnings 0): 0 errors, 0 warnings
npm run typecheck   # tsc --noEmit (strict): 0 errors
npm test            # Vitest 5: 31 test files passing, 244 tests passing (zero warnings)
npm run build       # Next.js 16.5 Turbopack production build across all 14 routes
```

Measured V8 coverage across `src/`: **70.76%** Statements, **59.36%** Branches, **71.84%** Functions, **72.14%** Lines (`95.78%` Statements on `src/lib/cost-engine`, `96.49%` on `src/lib/pricing/registry.ts`).

### Local Production-Build Mobile Lighthouse Measurements

Measured locally via headless Chrome (`npx lighthouse`) against `npx next start --port 3005` on `2026-12-18` *(these are **local production-build measurements**, not deployed production results on `https://tokenwise-ai-phi.vercel.app/`, where deployed Lighthouse reports have not yet been recorded; earlier `lighthouse-report.json` / `lighthouse-prod-report.json` files audited local `/` at `100` Perf / `100` A11y / `96` BP before Phase 3–5 additions)*:

| Page (Local `next start --port 3005`) | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Landing page (`/`) | **90** | **96** | **96** | **100** | `0.9 s` | `0.9 s` | `400 ms` | `0` |
| Optimizer (`/optimizer`) | **97** | **100** | **96** | **100** | `0.8 s` | `0.8 s` | `190 ms` | `0` |
| Public report (`/reports/[publicId]`) | Not run locally | — | — | — | — | — | — | — |

*(Deployed Lighthouse measurements against `https://tokenwise-ai-phi.vercel.app/` are not listed here because actual deployed Lighthouse audit JSON files do not yet exist.)*

---

## Engineering Trade-offs

| Decision | Selected Approach | Alternative Considered | Reason for Selection | Benefit | Limitation |
|---|---|---|---|---|---|
| Financial Calculation Boundary | Deterministic TypeScript engine (`optimizer.ts`) | Prompting Gemini to estimate savings directly | Financial estimates must be repeatable, cent-reconciled, and zero-hallucination | Works offline without keys; zero LLM math drift | Requires updating `pricingRegistry` when vendor prices change |
| Registry Architecture | Separated `19` active verified models from `17` archived `historicalModels` | Single flat table containing retired models (`gpt-4o`, `llama-3.1-70b`) | Eliminates stale recommendations while preserving saved draft compatibility | Zero duplicate rows; conservative task suitability | Users loading legacy drafts see validation prompts before calculating |
| Gemini Structured Schema | Simplified `responseJsonSchema` subset + server-side Zod normalization | Encoding full integer `min/max` & array bounds in Gemini schema | Strict JSON numeric ranges triggered Gemini `400 INVALID_ARGUMENT` state-space failures | Reliable `HTTP 200` extraction preserving unsupported model names | Requires maintaining alias maps alongside Zod validation |
| Auth & Database Isolation | Anonymous HMAC `tokenwise_sid` cookies + `server-only` `SUPABASE_SECRET_KEY` | Mandatory login flows or client-side Supabase anon RLS | Zero signup friction for visitors with zero exposure of leads or emails | Private-by-default DB tables and nested public allowlists | Anonymous cookies are browser-session bound across devices |
| Security & Mobile Performance | Fail-closed Redis Lua enforcement (`HTTP 503`) + `next/dynamic` workspace splitting | Fail-open in-memory limits + eager monolithic bundle | Protects the `$5/day` Gemini budget while cutting mobile `/optimizer` TBT from `820 ms` to `190 ms` | Zero-leak spend protection and `97` Mobile Lighthouse score | AI intake disables cleanly if Redis is down; tests await async chunk loads |

---

## Deployment

TokenWise AI is **successfully deployed on Vercel** at [https://tokenwise-ai-phi.vercel.app/](https://tokenwise-ai-phi.vercel.app/).

### Vercel Configuration & Post-Deploy Checklist

1. **Repository & Build**: Connected `miteshlohar2005/TokenWise-AI` on Vercel with `npm ci --legacy-peer-deps` and `npm run build` targeting domain `https://tokenwise-ai-phi.vercel.app/`.
2. **Production Environment Variables**: Ensure `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL` (`https://tokenwise-ai-phi.vercel.app`), `APP_BASE_URL` (`https://tokenwise-ai-phi.vercel.app`), `GEMINI_API_KEY`, `GEMINI_MODEL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `RESEND_REPLY_TO_EMAIL` are configured cleanly in Vercel Project Settings.
3. **Database Schema Verification**: Perform a read-only check that Supabase migrations `001`–`006` match table/constraint expectations rather than blindly reapplying existing migrations.
4. **Resend Sending Domain**: Verify DNS TXT/DKIM records for `RESEND_FROM_EMAIL` before testing unrestricted external recipient delivery.
5. **Post-Deploy Live Verification Remaining**:
   - Smoke-test live endpoints (`POST /api/ai/extract-workloads`, `POST /api/reports`, `POST /api/leads`, `GET /api/reports/[publicId]/pdf`).
   - Test a published `https://tokenwise-ai-phi.vercel.app/reports/[publicId]` URL in an **incognito browser window** to confirm public access without session cookies while unpublished IDs return `404`.
   - Run mobile Lighthouse against live deployed `https://tokenwise-ai-phi.vercel.app/`, `/optimizer`, and `/reports/[publicId]`.

### Live Links

- **Deployed URL**: [https://tokenwise-ai-phi.vercel.app/](https://tokenwise-ai-phi.vercel.app/)
- **Demo Video**: `[Pending walkthrough recording]`

---

## Required Credex Documentation

> **Primary Diary Notice:** Credex identifies **[BUILD_LOG.md](./BUILD_LOG.md)** as the **most important review document** for evaluating genuine daily engineering progression (`Hours worked`, `Shipped today`, `Learned`, `Stuck on`, `Tomorrow`). Developer working hours for Days 1–3 (`2026-12-16`–`2026-12-18`) and genuine entries for Days 4–6 (`Dec 19–21`) remain for manual completion by the developer.

| Document | Focus | Status |
|---|---|---|
| **[BUILD_LOG.md](./BUILD_LOG.md)** | **Credex Primary Review Doc — Genuine daily engineering diary (Days 1–3)** | Structured daily format; developer hours (`Dec 16–18`) & Days 4–6 (`Dec 19–21`) pending |
| [README.md](./README.md) | Project overview, screenshots, architecture diagrams, setup & API reference | Complete ([Live URL](https://tokenwise-ai-phi.vercel.app/) active; Demo Video pending) |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Technical architecture, security boundaries, DB & engine rules | Complete & synced |
| [DEVLOG.md](./DEVLOG.md) | Chronological technical history across Git commits & Phases 0–5 | Complete & synced |
| [RETRO.md](./RETRO.md) | Hardest bug, reversed decisions, prompt evolution, AI catches & self-rating | Evidence drafts complete; developer confirmation of subjective ratings pending |
| [TESTS.md](./TESTS.md) | Automated suite inventory across 31 files / 244 tests | Complete & synced |
| [PRICING_SOURCES.md](./PRICING_SOURCES.md) | Verified `2026-12-18` active pricing table (19 models) & 17 historical entries | Complete & synced |
| [MODEL_TIERS.md](./MODEL_TIERS.md) | Quality bands, 6-task suitability matrix, context & exclusion rules | Complete & synced |
| [PROMPTS.md](./PROMPTS.md) | Live Gemini extraction prompt contract, guardrails & schema notes | Complete & synced |
| [GTM.md](./GTM.md) | Target buyer profile, organic launch plan & acquisition channels | Complete (`639` words) |
| [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) | Tier pricing, margin assumptions, CAC:LTV & ARR sensitivity | Complete (`398` words) |
| [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) | Structured interview guide & outreach script (no fabricated interviews) | Templates ready; 3 genuine interviews pending |
| [LANDING_COPY.md](./LANDING_COPY.md) | Hero copy, 5 FAQs & explicitly tagged mock social proof placeholders | Complete (`377` words) |
| [METRICS.md](./METRICS.md) | Verified quality metrics vs. uncollected `TBD` product funnel metrics | Complete (`341` words) |

---

## Current Limitations

- **Live Runtime Audits Pending**: The application is deployed on Vercel ([https://tokenwise-ai-phi.vercel.app/](https://tokenwise-ai-phi.vercel.app/)), while live production Lighthouse audits, unrestricted Resend delivery checks, remote schema confirmation for migrations `005`–`006`, and incognito public `/reports/[publicId]` checks have not yet been recorded.
- **Official Pricing Boundaries**: `pricingRegistry` covers verified self-serve rates as of `2026-12-18`; DeepSeek (`2` active models) and Groq (`2` self-serve production GPT-OSS models) omit economical tiers rather than fabricating records, while Groq Llama Enterprise pricing requires vendor quotes.
- **Illustrative Meterline Discount**: The modeled 20% committed-spend discount is an illustrative platform assumption and not a guaranteed provider discount.
- **Automated Price Monitoring Inactive**: Price alert signups persist cleanly with verified token hashing, but no scheduled background cron job monitors live provider pricing pages yet.
- **Transactional Email Sender Restrictions**: Sending Resend emails to unrestricted external addresses requires verifying a custom sender DNS domain (`RESEND_FROM_EMAIL`).
- **Model Suitability Guidance**: Quality tier recommendations rely on conservative capability mappings and require evaluation on each team's actual production prompts.

---

## Author

**Mitesh Lohar**<br />
Computer Engineering | Backend Development | AI Engineering

- GitHub: [https://github.com/miteshlohar2005](https://github.com/miteshlohar2005)
- LinkedIn: [https://www.linkedin.com/in/mitesh-ramesh-lohar/](https://www.linkedin.com/in/mitesh-ramesh-lohar/)
- Repository: [https://github.com/miteshlohar2005/TokenWise-AI](https://github.com/miteshlohar2005/TokenWise-AI)
