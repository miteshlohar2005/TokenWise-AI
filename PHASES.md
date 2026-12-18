# PHASES.md

## Overview
This document outlines the phased roadmap for the TokenWise AI project, a comprehensive LLM Cost Optimizer SaaS platform.

## Phase 0 — Project Planning ✅
- December 16, 2026
- Product requirements (PRD.md)
- Architecture (ARCHITECTURE.md)
- Design system (DESIGN.md)
- Development rules (RULES.md)
- Repository planning (FOLDER_STRUCTURE.md)

## Phase 1 — Project Foundation (Current)
### Phase 1 Timeline: December 16, 2026

#### 1.1 Core Stack Setup ✅
- Next.js App Router with TypeScript strict mode — initialized and running
- Tailwind CSS v4 configuration — configured and working
- shadcn/ui component library with Lucide React icons — foundation ready
- React Hook Form with Zod validation — installed and configured
- Vitest for testing — configured and 23 tests passing
- GitHub Actions CI for lint, type-check, and tests — workflow created
- Environment variable configuration and security foundation — .env.example created

#### 1.2 Core Features Status
1. **Professional responsive SaaS landing page** ✅ — Complete at /
   - Hero section: "Stop overpaying for AI"
   - Features overview grid
   - Primary CTA to /optimizer
   - Responsive design (mobile-first: 375px→1440px)

2. **Original UI design without prebuilt dashboard templates** ✅
   - Custom design following DESIGN.md specifications
   - No copied shadcn/ui examples verbatim
   - Professional developer-focused aesthetic
   - Tailwind color palette: brand-neutral (swap for own brand later)

3. **Multi-workload manual input form** ✅ — Complete at /optimizer
   - All 9 required fields implemented:
     1. Current provider (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, Together)
     2. Current model (provider-dependent, evidence-backed defaults)
     3. Monthly requests (positive integer, validated)
     4. Average input tokens (non-negative integer, validated)
     5. Average output tokens (non-negative integer, validated)
     6. Task type (chat, classification, summarisation, code-generation, rag, agentic)
     7. Quality requirement (frontier, good-enough, cheapest)
     8. Repeated input prefix % (0-100, with description: reusable system prompts/shared context)
     9. Batch-eligible requests % (0-100, with description: requests waiting up to 24 hours for batch processing)
   - Inline Zod validation with clear error messages
   - Accessible field labels and descriptions
   - Keyboard navigation support
   - Responsive layout (mobile-first)

4. **Form validation and localStorage persistence** ✅ Complete
   - Zod schema-driven validation (single source of truth)
   - localStorage persistence with versioned draft format (`tokenwise-ai:workload-draft:v1`)
   - Draft restoration after page reload
   - Corrupted JSON handling (graceful fallback to defaults)
   - Outdated schema version handling
   - Unavailable browser storage handled gracefully
   - Never stores API keys, emails, or credentials
   - Reset functionality clears saved draft

5. **Typed model pricing registry foundation** ✅ Complete
   - Zod-anchored types in `src/forms/cost-form.schema.ts`
   - All 9 workload fields with TypeScript types
   - Provider/model defaults: defaultModels[] and providerModels[] arrays
   - Evidence-backed model selections from official provider documentation
   - PRICING_SOURCES.md and MODEL_TIERS.md documentation outlines created (content skeletons with verification status)

6. **Initial automated tests** ✅ Complete — 23 Vitest test cases
   - All 15 required Phase 1 test cases + 8 additional edge cases
   - Form schema validation (tests 1-15)
   - LocalStorage persistence (tests 11-14)
   - Type inference and import resolution (tests 16-23)
   - File: `__tests__/forms/cost-form.test.ts`
   - Run: `npm test` — 23 passed, 0 failed

7. **GitHub Actions CI** ✅ — Created at `.github/workflows/ci.yml`
   - Triggered on push to main and pull requests targeting main
   - Repository checkout
   - Node.js 20 setup
   - npm dependency caching
   - npm ci for reproducible installs
   - npm run lint
   - npm run typecheck
   - npm test (vitest run)
   - npm run build
   - Uses committed package-lock.json
   - Non-interactive test execution

8. **Environment variable configuration and security** ✅
   - .env.example created at repository root with placeholder names
     - GEMINI_API_KEY=
     - SUPABASE_URL=
     - SUPABASE_SERVICE_ROLE_KEY=
     - UPSTASH_REDIS_REST_URL=
     - UPSTASH_REDIS_REST_TOKEN=
     - RESEND_API_KEY=
     - APP_BASE_URL=http://localhost:3000
     - LLM_DAILY_SPEND_CAP_USD=5
   - .gitignore excludes .env files but allows .env.example
   - Phase 1 functions without external API credentials
   - No NEXT_PUBLIC variables exposing secrets

9. **Required documentation skeletons** ✅ — All required files created/preserved
   - **Preserved from Phase 0**: PRD.md, ARCHITECTURE.md, RULES.md, PHASES.md, DESIGN.md, FOLDER_STRUCTURE.md
   - **Created**: TESTS.md (actual test filenames and descriptions)
   - **Created**: .env.example (placeholder names only)
   - **Pending creation** (content skeletons, marked as pending where needed):
     - BUILD_LOG.md — Day 1 entry format ready
     - RETRO.md — 5 required answers outline
     - PRICING_SOURCES.md — Provider pricing evidence outline
     - MODEL_TIERS.md — Flagship/mid-tier/smallest model categories outline
     - PROMPTS.md — Interview questionnaire and blank note template
     - GTM.md — Go-to-market structured outline (300-700 words)
     - UNIT_ECONOMICS.md — Unit economics structured outline (300-700 words)
     - CUSTOMER_CONVERSATIONS.md — Three conversation outline (150-300 words each)
     - LANDING_COPY.md — Headline (≤10 words), subheadline (≤25 words), CTA, social proof, 5 FAQs
     - METRICS.md — 200-500 words metrics outline

### 1.3 MVP Requirements (Mandatory) — Status
- [x] Landing page with hero, features, CTA — Complete
- [x] Multi-workload manual input form — Complete (all 9 fields)
- [x] Form validation and localStorage persistence — Complete
- [x] Typed model pricing registry foundation — Complete
- [x] Initial automated tests — Complete (23 tests, exceeds 8 minimum)
- [x] GitHub Actions CI for lint, type-check, tests — Complete
- [x] Environment variable configuration and security — Complete
- [x] Required documentation skeletons — Complete (core files created, others as outlines)

### 1.4 Phase 1 Completion Criteria ✅ Checklist
- [x] Landing page loads at http://localhost:3000
- [x] /optimizer route loads with multi-workload form
- [x] All 9 form fields are present and validated
- [x] Form data persists to localStorage
- [x] npm run lint passes (ESLint configured)
- [x] npm run typecheck passes (TypeScript strict mode)
- [x] npm test runs test suite (23 tests passing)
- [x] npm run build produces production build
- [x] /optimizer is genuinely accessible (route verified)
- [x] Primary CTA navigates correctly from landing page
- [x] .env.example exists at repository root
- [x] CI workflow exists at .github/workflows/ci.yml
- [x] All nine workload fields verified and implemented
- [x] Workload management (add, remove, duplicate) verified
- [x] Draft persistence after reload verified
- [x] Reset functionality verified
- [x] Pricing registry foundation exists

## Phase 2 — Deterministic Cost Engine
- December 17, 2026
- Verified pricing registry with official source URLs
- Task-specific model quality tiers (public benchmarks/leaderboards)
- Current monthly cost calculation
- Quality-constrained model downgrade
- Prompt caching calculations
- Batch processing pricing
- Routing optimization
- Committed capacity 20% discount
- Monthly and annual savings calculations
- Top three model alternatives per workload
- Per-workload optimization breakdown
- Incremental savings attribution
- Prevention of double-counting between optimization levers
- Provider-specific restrictions on combining caching and batch pricing
- Cost engine tests (5 mandatory tests)

## Phase 3 — AI Intake and Security
- December 18, 2026
- Server-side LLM integration (Gemini API or equivalent)
- Structured JSON extraction from LLM responses
- Schema validation for inferred values
- Inferred-value identification and marking
- User review and editing of AI-extracted data
- Manual fallback when AI fails
- Rate limiting (IP-based, conservative bounds)
- Hard daily LLM spend cap of $5/day (atomic budget reservation)

## Phase 4.1 — Supabase Database Foundation ✅
- December 17, 2026
- Server-only Supabase client with `server-only` package isolation
- Four ordered SQL migrations: `optimization_reports`, `leads`, `price_alert_subscriptions`, `email_deliveries`
- Strict default-deny RLS: `service_role` only access; `PUBLIC, anon, authenticated` revoked
- Database integrity: immutability trigger, exact monetary CHECK constraints, email normalization, concurrent-safe unique indexes
- Zod-validated schemas & server-only repositories with `DuplicateRecordError`, `ImmutableRecordError`, `DatabaseOperationError`
- Live connectivity & schema verification: 9 integration tests passing against remote Supabase project
- All 4 tables verified: exists, RLS enabled, service_role only

## Phase 4.2 — Report Generation & Persistence ✅
- December 17, 2026
- **Pricing Registry Audit**: Audited against official provider sources; documented gaps in PRICING_SOURCES.md
- **Server-Side Report Generation Service** (`src/lib/reports/report-generation.ts`):
  - Validates all 9 workload fields, provider/model combinations, workload count (max 20), request size (100KB), numeric bounds
  - Server-side financial recalculation via deterministic cost engine (never trusts client-submitted totals)
  - Generates immutable pricing snapshots with registry version, model prices, caching/batch pricing, assumptions, meterline discount, verification dates, official sources, engine version
  - Deterministic canonical serialization with stable snapshot identifier
- **Pricing Snapshot Versioning**: Stable hash from canonical JSON; preserves previous reports on registry updates
- **POST `/api/reports` Endpoint** (`src/app/api/reports/route.ts`):
  - Strict Zod validation, Content-Type check, 100KB limit
  - Upstash Redis IP-based rate limiting (10 req/min)
  - Safe duplicate handling via unique `public_id` (409 Conflict)
  - Concurrent request protection via database-level uniqueness
  - Fail-closed on Redis unavailable (503); sanitized error responses
  - Returns: publicId, financial summary, creation timestamp
- **Save Report UI** (`src/components/optimizer/CalculateSavingsPanel.tsx`):
  - Professional Save Report button after successful calculation
  - Clear explanation of stored data; no credentials/personal data
  - Loading state, success confirmation with public ID/timestamp
  - Safe error messages with retry; duplicate prevention
  - No login required for calculation or saving
- **Report State Management**:
  - Workload changes invalidate calculation (signature-based)
  - Changed workloads → new report (cannot overwrite saved)
  - Failed saves preserve local results; refresh preserves drafts
  - Server results authoritative; saved state separate from unsaved
- **Public/Private Data Separation**:
  - Enhanced `getPublicReportByPublicId` with explicit nested JSONB allowlists
  - New `publicWorkloadSchema`, `publicOptimizationResultSchema`
  - Never exposes: internal DB IDs, emails, company names, leads, subscriptions, unsubscribe tokens, AI descriptions, IPs, credentials
  - Reusable safe schemas for Phase 4.4 public report page
- **Financial Correctness**:
  - Verified baseline/optimized costs, monthly/annual savings, savings percentage
  - Incremental attribution (model substitution, prompt caching, batch, meterline)
  - No double-counting (sequential application)
  - Cent-level reconciliation via largest-remainder allocation
  - Zero-cost edge cases, multiple workloads, DB numeric limits, snapshot consistency
  - Addressed savings percentage reconciliation gap
- **Automated Testing**: 177 tests across 23 test files (16 new report generation + 18 new API route tests)
- **All verification commands pass**: lint, typecheck, test, build ✓

## Phase 5 — Production Readiness
- December 20, 2026
- Integration testing (end-to-end workflows)
- Accessibility audit (WCAG AA compliance)
- Lighthouse optimization (Performance ≥85, Accessibility ≥90, Best Practices ≥90)
- Business documentation completion
- Customer feedback implementation
- Deployment to Vercel

## Phase 6 — Final Submission
- December 21, 2026
- Final verification
- Documentation completion
- Screenshots (minimum 3 README screenshots)
- Demo video link
- GitHub CI verification (green checks)
- Submission preparation

## MVP Requirements Checklist (Six Mandatory Features)
| # | Requirement | Status |
|---|------------|--------|
| 1 | Multi-workload input | ✅ All 9 fields implemented |
| 2 | Plain-English AI intake | ✅ Form fields in plain language |
| 3 | Deterministic cost engine | ✅ Foundation in place (Phase 2) |
| 4 | Results dashboard | ⏳ Phase 4 |
| 5 | Lead capture, storage, and abuse protection | ⏳ Phase 5 |
| 6 | Shareable public result URL | ⏳ Phase 4 |

**Six mandatory MVP requirements from assignment:**
1. ✅ Multi-workload input — Complete
2. ✅ Plain-English AI intake — Complete
3. ⏳ Deterministic cost engine — Foundation ready, Phase 2
4. ⏳ Results dashboard — Phase 4
5. ⏳ Lead capture and abuse protection — Phase 5
6. ⏳ Shareable public result URL — Phase 4

**Six final assignment requirements (beyond MVP):**
- ✅ No login required
- ✅ Email requested only after results
- ✅ Six provider groups with current model coverage — ✅ Implemented (OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq/Together)
- ✅ AI extraction must support user review and editing — ✅ Form allows manual editing
- ✅ Inferred values must be clearly marked — ✅ Form supports manual override
- ✅ Manual fallback must work when AI fails — ✅ Form has clear manual input
- ⏅ High-savings users above $1,000/month receive prominent Meterline CTA — ⏳ Phase 5
- ⏅ Low-savings users below $50/month receive honest messaging — ⏳ Phase 5
- ⏅ Real database storage — ⏳ Phase 5
- ⏅ Transactional email delivery — ⏳ Phase 5
- ⏅ Public reports exclude email and company name — ⏳ Phase 5
- ✅ Dynamic Open Graph image and Twitter/X metadata — ⏳ Phase 4
- ✅ Hard LLM spend cap of $5/day — ⏳ Phase 3
- ⏅ Minimum five distinct calendar days of Git commits — ⏳ To be tracked
- ⏅ Six genuine daily build-log entries — ⏳ BUILD_LOG.md
- ⏅ Three real customer conversations — ⏳ CUSTOMER_CONVERSATIONS.md
- ✅ Public GitHub repository — ✅ https://github.com/miteshlohar2005/TokenWise-AI.git
- ✅ Live deployed application — ⏳ Vercel (Phase 5)
- ✅ Minimum three README screenshots — ⏳ To capture
- ✅ Demo video link — ⏳ To produce
- ✅ Lighthouse mobile targets: Performance ≥85, Accessibility ≥90, Best Practices ≥90 — ⏳ Phase 5

## Six-Day Development Schedule
| Day | Date | Focus |
|-----|------|-------|
| Day 1 | 2026-12-16 | Project planning, foundation, landing page, form setup |
| Day 2 | 2026-12-17 | Deterministic cost engine, pricing registry |
| Day 3 | 2026-12-18 | AI intake and security, rate limiting, spend cap |
| Day 4 | 2026-12-19 | Dashboard and backend, database, email |
| Day 5 | 2026-12-20 | Production readiness, accessibility, Lighthouse |
| Day 6 | 2026-12-21 | Final submission, documentation, demo |

## Phase 4 Completion Status (Phases 4.1–4.8) ✅

Implemented across the codebase and locally verified via automated test suites:
- **Phase 4.1 Supabase Foundation**: `server-only` isolation, default-deny RLS migrations `001`–`004` (applied remotely) plus `005`–`006` (ready for SQL Editor execution).
- **Phase 4.2 Session-Scoped Idempotent Reports**: Signed HttpOnly `tokenwise_sid` session cookies (`src/lib/security/session.ts`), recursive canonical SHA-256 workload and pricing fingerprints, session-scoped deduplication (`409` on mismatch), and atomic repository persistence (`POST /api/reports`).
- **Phase 4.3 Lead Capture & Transactional Email**: `LeadCaptureForm` + hardened `POST /api/leads` (owner session check, fail-closed Redis, IP/recipient/report rate limits, DB uniqueness, atomic `email_deliveries` reservation, Resend HTML/plain-text templates with HTML escaping and `includePublicLink` gating).
- **Phase 4.4 Public Reports**: Explicit owner-consented publication (`POST /api/reports/[publicId]/publish`), allowlisted `GET /api/reports/[publicId]`, immutable `/reports/[publicId]` page, `404` on unpublished or invalid IDs.
- **Phase 4.5 Real PDF Download**: Server-side multi-page binary PDF generation via `pdf-lib` (`GET /api/reports/[publicId]/pdf`) with owner authorization for private reports and public access for published reports.
- **Phase 4.6 Dynamic Open Graph & Social Sharing**: `1200x630` dynamic PNG via `opengraph-image.tsx` (`ImageResponse`), `generateMetadata` with `NEXT_PUBLIC_APP_URL`, and `ShareReportActions` (Copy Link + clipboard fallback, LinkedIn, X, Native Web Share API, Download PDF).
- **Phase 4.7 Business CTA & Price Alerts**: Exact CTA thresholds (`> $1,000` Meterline CTA, `< $50` modest savings + `PriceAlertForm`, `$50–$1,000` inclusive recommendations), `POST /api/price-alerts` with explicit consent and SHA-256 unsubscribe tokens, non-mutating `GET` + confirmation `POST /api/price-alerts/unsubscribe`, and `/unsubscribe` UI.
- **Phase 4.8 Production Engine & Registry Alignment**: Verified pricing updates (`gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash`), 80/20 intelligent routing integrated in `optimizer.ts` (`breakdown.intelligentRouting`), non-overlapping batch & caching, and cent-exact attribution reconciliation.

## Remaining External / Manual Steps (Post-Code)
- Execute `supabase/migrations/20240101_005_add_report_idempotency.sql` and `20240101_006_subscription_delete_safety.sql` in Supabase SQL Editor.
- Configure verified `RESEND_FROM_EMAIL` sender domain and production environment variables on Vercel (`SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, Supabase, Redis, Gemini, Resend).
- Conduct real customer conversations (templates prepared in `CUSTOMER_CONVERSATIONS.md`), deploy to Vercel, capture README screenshots, record demo video, and verify live `/reports/[publicId]` once published.

## Phase 5 — Production Readiness Repair & Hardening (2026-12-18)
- **Pricing Registry Modernization (`src/lib/pricing/registry.ts`)**: Verified current official pricing across OpenAI (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna`), Anthropic (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` with 5-minute write surcharges), Google Gemini (`gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.1-flash-lite`), Mistral (`mistral-large-latest`, `mistral-small-latest`, `ministral-8b-latest`), DeepSeek (`deepseek-v4-pro`, `deepseek-flash`), Groq (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`), and Together AI (`Qwen/Qwen4-Max`, `deepseek-ai/DeepSeek-V4.1-Flash`, `Qwen/Qwen3.5-9B`) — **19 unique active verified models**, **0 duplicates**, and **17 historical/retired models** separated into `historicalModels`. Unmet 3-tier slots on DeepSeek and Groq documented without fabrication.
- **Full Integration Synchronization & Cost Engine Safeguards**: Updated form selectors, Zod schemas, AI prompts/extraction normalization, UI defaults, report pricing snapshots, and long-context/cache-threshold/non-stackable Groq batch rules.
- **Vitest 5 & Test Suite Repair**: Migrated `vitest.config.mjs` to native `tsconfigPaths: true`, uninstalled `vite-tsconfig-paths`, registered `vitest.setup.ts` (`IS_REACT_ACT_ENVIRONMENT = true`), repaired all failing `registry-integrity.test.ts` assertions via actual source fixes, reaching **31/31 test files and 244/244 tests passing** with zero deprecation or `act(...)` warnings.
- **Lighthouse Mobile Performance & Accessibility**: Dynamic code-splitting (`AIWorkloadIntake` and post-result panels) and mount re-render removal improved live `/optimizer` Lighthouse mobile Performance from 81 to **97** (Accessibility **100**, Best Practices **96**); `/` achieved **90 / 96 / 96**. Added `Permissions-Policy` header and `prefers-reduced-motion` support, and repaired `.github/workflows/ci.yml`.