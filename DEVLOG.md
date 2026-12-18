# DEVLOG.md — Technical Development Log

This document records the technical engineering history, architectural decisions, debugging resolutions, testing evolution, and measured verification outcomes of **TokenWise AI** from repository initialization (`2026-12-16`) through Phase 5 production readiness (`2026-12-18`). It is distinct from [BUILD_LOG.md](./BUILD_LOG.md), which tracks daily developer diary logs and working hours.

---

## 1. Project Overview

TokenWise AI is a B2B SaaS web application for analyzing and optimizing Large Language Model (LLM) API spending without requiring user API keys or mandatory login. Built on **Next.js 16.5 (App Router + Turbopack)**, **React 19**, **TypeScript (`strict: true`)**, **Tailwind CSS v4**, and **Vitest 5**, the application combines:
- Manual 9-field workload modeling and optional natural-language extraction (`Describe with AI` via `@google/genai`).
- A deterministic TypeScript financial optimization engine computing model substitution, `80/20` task-aware routing, verified prompt caching, batch processing, and a modeled 20% Meterline committed discount.
- Server-only PostgreSQL persistence (Supabase), Redis Lua-enforced rate limits and `$5/UTC-day` AI spend caps (Upstash), transactional email summaries (Resend), multi-page binary PDF exports (`pdf-lib`), owner-consented public sharing, dynamic `1200x630` Open Graph images, and SHA-256 token-secured price alert subscriptions.

---

## 2. Development Timeline Based on Actual Git History

All commits recorded in Git on branch `main` as of **2026-12-18**:

| Commit | Timestamp (Local) | Author | Summary | Scope |
|---|---|---|---|---|
| `d8a09c7` | `2026-12-16 09:30:42 +0530` | `miteshlohar2005` | `chore: initialize TokenWise AI repository` | 1 file (`.gitignore`) |
| `3e42245` | `2026-12-16 10:05:01 +0530` | `miteshlohar2005` | `docs: complete phase 0 product planning and architecture` | 7 files (+1,097 lines) — `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `FOLDER_STRUCTURE.md`, `PHASES.md`, `RULES.md`, `README.md` |
| `1916c75` | `2026-12-16 11:48:23 +0530` | `miteshlohar2005` | `feat: complete phase 1 foundation with professional UI and 35 automated tests` | 47 files (+11,962 / -247) — Next.js scaffold, landing page, `/optimizer` workspace, `localStorage` persistence, CI, 35 tests |
| `0186386` | `2026-12-16 17:13:15 +0530` | `miteshlohar2005` | `feat: implement LLM cost optimization engine, results dashboard and 99 automated tests` | 36 files (+4,269 / -209) — `pricingRegistry`, deterministic `optimizer.ts`, `CalculateSavingsPanel`, `ResultsDashboard`, 99 tests |
| `ce9b35b` | `2026-12-16 23:43:30 +0530` | `miteshlohar2005` | `feat: implement live AI workload extraction, security hardening and 117 automated tests` | 27 files (+5,048 / -536) — `/api/ai/extract-workloads`, `@google/genai`, `AIWorkloadIntake`, atomic Redis Lua rate limits & `$5/day` budget, cent reconciliation, 117 tests |
| `bb5d208` | `2026-12-17 23:11:32 +0530` | `miteshlohar2005` | `feat: implement secure reports, lead capture, PDF export, public sharing and price alerts with 213 tests` | 69 files (+12,221 / -443) — Supabase migrations `001`–`006`, `server-only` repositories, HMAC sessions, reports/leads/publish/PDF/OG/price-alert routes, Resend service, 213 tests |
| `40cb482` | `2026-12-18 16:20:53 +0530` | `miteshlohar2005` | `feat: modernize pricing registry, optimize performance and strengthen production readiness with 244 tests` | 48 files (+18,167 / -955) — 19 active + 17 historical pricing models, financial edge-case hardening, native Vitest `tsconfigPaths`, `next/dynamic` code splitting, mobile Lighthouse `90/97` Perf, 244 tests |

> **Calendar-Day Note:** Git commits currently span **3 calendar days** (`2026-12-16`, `2026-12-17`, `2026-12-18`). Additional genuine commits on December 19–21 are still required to satisfy the 5-distinct-calendar-day submission target.

---

## 3. Phase-Wise Implementation Details (Phase 0 to Phase 5)

- **Phase 0 — Planning & Architecture (`3e42245`)**: Defined core product requirements ([PRD.md](./PRD.md)), architecture boundaries ([ARCHITECTURE.md](./ARCHITECTURE.md)), visual design system ([DESIGN.md](./DESIGN.md)), repository rules ([RULES.md](./RULES.md)), phased delivery plan ([PHASES.md](./PHASES.md)), and folder layout ([FOLDER_STRUCTURE.md](./FOLDER_STRUCTURE.md)).
- **Phase 1 & 1.5 — UI Foundation & Optimizer Workspace (`1916c75`)**: Configured Next.js 16.5 App Router, ESLint flat config (`--max-warnings 0`), strict TypeScript, Tailwind CSS v4 `@theme` tokens (`src/styles/globals.css`), responsive 11-section B2B landing page (`src/app/page.tsx`), canonical 9-field grouped optimizer form (`OptimizerWorkspace.tsx`, `WorkloadCard.tsx`, `FormField.tsx`, `Button.tsx`), React Hook Form + Zod schema (`src/forms/cost-form.schema.ts`), and versioned `localStorage` draft persistence (`src/lib/storage.ts`, key `tokenwise-ai:workload-draft:v1`). Cleaned internal phase jargon out of customer-facing copy.
- **Phase 2 & 2.5 — Pricing Registry, Deterministic Engine & Results UI (`0186386`)**: Built `pricingRegistry` (`src/lib/pricing/registry.ts`), deterministic optimization engine (`src/lib/cost-engine/optimizer.ts`), integration bridge (`CalculateSavingsPanel.tsx`), and full results suite (`ResultsDashboard.tsx`, `CostSummary.tsx`, `SavingsBreakdown.tsx`, `SavingsChart.tsx`, `WorkloadResults.tsx`, `ModelRecommendations.tsx`, `AssumptionsPanel.tsx`, `BusinessCTA.tsx`). Added `formatCompactTokenCount` (`1K`/`1M`/`2.5B`) and unsupported-model draft recovery without silent substitution.
- **Phase 3 — Live AI Workload Intake & Security Hardening (`ce9b35b`)**: Added natural-language workload extraction (`src/components/optimizer/AIWorkloadIntake.tsx`, `POST /api/ai/extract-workloads`, `src/lib/ai/*`), Upstash REST + `ioredis` adapter (`src/lib/security/redis.ts`), atomic Lua rate limiting (`rate-limit.ts`), proxy-hardened client IP hashing (`client-ip.ts`), atomic `$5/UTC-day` Gemini spend cap (`ai-budget.ts`), and integer-cent ledger allocation (`allocateCentsExactly`).
- **Phase 4 — Persistence, Email, Public Reports, PDF, OG & Price Alerts (`bb5d208`)**: Implemented PostgreSQL schema & strict `service_role` RLS (`supabase/migrations/20240101_001` through `006`), `server-only` Supabase client & 4 repositories, HMAC-SHA256 signed `HttpOnly` anonymous sessions (`session.ts`), recursive canonical SHA-256 workload/pricing fingerprinting (`canonical-serializer.ts`), session-scoped idempotent `POST /api/reports` (`201`/`200`/`409`), lead capture & XSS-safe Resend email delivery (`POST /api/leads`, `LeadCaptureForm.tsx`, `email-service.ts`), owner-consented public publication & allowlisted views (`POST /api/reports/[publicId]/publish`, `GET /api/reports/[publicId]`, `src/app/reports/[publicId]/page.tsx`), multi-page binary PDF generator (`pdf-lib` at `/api/reports/[publicId]/pdf`), dynamic `1200x630` PNG Open Graph cards (`opengraph-image.tsx`), social sharing actions (`ShareReportActions.tsx`), and SHA-256 token price alert subscription + safe non-mutating `GET` / confirmation `POST` unsubscribe (`/api/price-alerts`, `/api/price-alerts/unsubscribe`, `/unsubscribe`).
- **Phase 5 — Production Readiness Repair (`40cb482`)**: Reproduced and resolved two failing registry integrity tests, modernized the active pricing registry to 19 verified models across 7 providers (with 17 archived historical entries), enforced long-context/cache-threshold/non-stackable discount financial rules, migrated Vitest 5 to native `tsconfigPaths: true` + `vitest.setup.ts`, added `Permissions-Policy` + reduced-motion CSS, fixed `.github/workflows/ci.yml`, and optimized `/optimizer` mobile Lighthouse performance from `81` to `97`.

---

## 4. Important Technical Decisions & Their Reasoning

1. **Deterministic TypeScript Cost Engine Separated from LLM Intake**: Gemini is strictly constrained by prompt and schema to parameter extraction (`Provided` / `Inferred` / `Missing`), never price lookup or savings calculation. Financial modeling executes deterministically in [`src/lib/cost-engine/optimizer.ts`](./src/lib/cost-engine/optimizer.ts), guaranteeing reproducibility, cent-exact reconciliation, and zero hallucinated ROI.
2. **Zod Single Source of Truth**: [`src/forms/cost-form.schema.ts`](./src/forms/cost-form.schema.ts) derives selectable models directly from active `pricingRegistry` entries, preventing drift across form validation, `localStorage` draft restoration, API route inputs, and AI extraction normalization.
3. **Largest-Remainder Integer-Cent Allocation (`allocateCentsExactly`)**: Floating-point intermediate math preserves exact token-level accuracy, while displayed monthly savings and optimization lever attributions (`modelSubstitution`, `promptCaching`, `batchProcessing`, `meterlineDiscount`) are reconciled in integer cents so displayed rows always sum to total displayed savings.
4. **Database Default-Deny RLS + Explicit Nested Allowlists**: Instead of relying on client-side Supabase queries or anon/authenticated RLS policies, `supabase-client.ts` and all repositories import Next.js `server-only`, use `SUPABASE_SECRET_KEY`, revoke `PUBLIC, anon, authenticated` privileges, and enforce Zod nested projections (`publicOptimizationReportSchema`) before public serialization.
5. **Session-Scoped Operation Idempotency (`409` Conflict Guard)**: Unauthenticated users receive an HMAC-SHA256 signed `HttpOnly` cookie (`tokenwise_sid`). Report persistence pairs `(session_id_hash, idempotency_key)` with `canonical_workload_fingerprint` and `pricing_snapshot_fingerprint`, returning `200` on safe retries and `409 Conflict` if an idempotency key is reused with different payloads.
6. **Non-Silent Historical Model Separation**: Legacy drafts referencing retired models (`gpt-4o`, `gemini-1.0-pro`, etc.) are never silently replaced; they load intact with `role="alert"` prompts and block calculation until the user explicitly chooses an active verified model.

---

## 5. Actual Development Challenges & Solutions

- **Early Build & Tailwind v4 Tooling Conflicts**: Initial setup hit `@mui/material/jsx-runtime` `tsconfig` conflicts, `"type": "commonjs"` module mismatches, missing ESLint flat config, and Tailwind v4 ignoring `@tailwind` directives in favor of `@import "tailwindcss"` + `@theme` CSS tokens (`1916c75`).
- **Next.js 16 Smooth Scroll Dev-Overlay Warning**: Setting `scroll-behavior: smooth` in `globals.css` without `data-scroll-behavior="smooth"` on `<html>` triggered Next.js's runtime overlay warning; resolved in `src/app/layout.tsx`.
- **Dependent Select & LocalStorage Save Loop**: Switching providers reset `#provider` while React Hook Form kept an unmatched `#model` DOM value, and mount-time draft restoration triggered immediate overwrite saves; resolved using React Hook Form `<Controller>` and `skipNextSaveRef`.
- **Gemini `400 INVALID_ARGUMENT ("too many states for serving")`**: Integer `minimum`/`maximum` (`0..100`) and array `minItems`/`maxItems` bounds inside Gemini `responseJsonSchema` exceeded serving state limits during Phase 3 live extraction testing; solved by simplifying `AI_EXTRACTION_RESPONSE_JSON_SCHEMA` to Gemini's supported subset while enforcing exact bounds with Zod server-side (`ce9b35b`).
- **React Hydration Browser Extension Attributes**: Console hydration warnings containing `fdprocessedid` attributes were investigated across `Button.tsx`, `OptimizerWorkspace.tsx`, `CalculateSavingsPanel.tsx`, and `layout.tsx` and confirmed to originate from browser-extension DOM injection rather than non-deterministic app state.
- **Phantom Edit Verification & Compilation Recovery**: Prior partial Phase 2.5 and Phase 4 reports missed wiring `CalculateSavingsPanel.tsx` into `OptimizerWorkspace.tsx` and left 17 TypeScript + 11 ESLint errors; resolved by isolating integration components, removing `as any` casts on `ExtractWorkloadsResult`, fixing async `supabaseHealth`/`createSupabaseClient` awaits in `src/app/api/leads/route.ts`, and verifying clean `tsc --noEmit` + `eslint` gates (`0186386`, `bb5d208`).
- **Vitest 5 Warnings & `next/dynamic` Act Synchronization**: Deprecated `vite-tsconfig-paths` was replaced by native Vite `resolve: { tsconfigPaths: true }`; React `act(...)` warnings from dynamic chunk loading (`AIWorkloadIntake`, `ResultsDashboard`) were eliminated by registering `vitest.setup.ts` (`IS_REACT_ACT_ENVIRONMENT = true`) and awaiting chunk settlement inside controlled `act` loops (`40cb482`).

---

## 6. Pricing Registry Modernization & Financial Correctness

In Phase 5 (`40cb482`), live vendor documentation audits (`2026-12-18`) replaced stale/duplicate entries in [`src/lib/pricing/registry.ts`](./src/lib/pricing/registry.ts):
- **Reproduced Failures Fixed**: Eliminated duplicate `llama-3.1-70b` records under Together AI and replaced mis-tiered `mixtral-8x7b` (`flagship`) with 3 unique active serverless models (`Qwen/Qwen4-Max`, `deepseek-ai/DeepSeek-V4.1-Flash`, `Qwen/Qwen3.5-9B`).
- **Active vs. Historical Separation**: Established **19 unique active verified models** across 7 provider groups and moved **17 deprecated/retired models** into `historicalModels`. Disclosed unmet economical tiers on DeepSeek (2 active API models) and Groq (2 active self-serve production GPT-OSS models) without fabricating or duplicating rows.
- **Engine Safeguards**:
  - Tiered long-context pricing resolution (`resolvePricingForRequestLength`: `>272k` on OpenAI GPT-6 models, `>100k` on Claude Haiku 5.5).
  - Per-model `minCacheablePrefixTokens` (`4,096` tokens for Gemini implicit caching, `64` for Mistral Large 4, `1,024` elsewhere).
  - Explicit 5-minute TTL `cachedWritePricePerMillion` charges for Anthropic (`1.25x`), plus automatic skip when hourly cache storage fees apply.
  - Mutual exclusion on Groq (`batchAndCachingCombinable: false`), choosing the higher net discount and logging skip reasons cleanly.
  - Active-only, verified-only alternative recommendations respecting `supportedTaskTypes`, `qualityRequirement`, `contextWindow`, and `maxOutputTokens`.

---

## 7. AI Integration & Security Improvements

- **Extraction Pipeline ([`src/app/api/ai/extract-workloads/route.ts`](./src/app/api/ai/extract-workloads/route.ts))**: Validates content-type, payload size, and text length (`<= 4,000` chars); normalizes model/provider aliases and enum strings without overriding unsupported model IDs.
- **Atomic Budget & Retries ([`src/lib/security/ai-budget.ts`](./src/lib/security/ai-budget.ts))**: Uses Redis Lua `EVAL` on `budget:{YYYY-MM-DD}` and `budget:reservation:{YYYY-MM-DD}` with `$5` default daily ceiling. Every Gemini attempt (including retries) reserves an independent ceiling, accounts for `thoughtsTokenCount`, settles against the UTC day stored inside the reservation ID across midnight rollovers, and retains reservations whenever upstream billing is uncertain (timeouts or network/5xx errors).
- **Rate Limiting & Header Hardening ([`rate-limit.ts`](./src/lib/security/rate-limit.ts), [`client-ip.ts`](./src/lib/security/client-ip.ts))**: Single atomic `EVAL` (`INCR` + `PEXPIRE` on first hit), salted SHA-256 bucket keys, ignored client-spoofable forwarding headers unless `VERCEL=1` or `TRUST_PROXY_HEADERS=true`, and fail-closed `HTTP 503` responses with manual entry fallback.
- **HTTP Response Headers ([`next.config.js`](./next.config.js))**: CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

---

## 8. Database & Report Implementation

- **Schema & Migrations (`supabase/migrations/20240101_001`–`006`)**: Normalized tables for `optimization_reports`, `leads`, `price_alert_subscriptions`, and `email_deliveries` enforcing `CHECK` monetary reconciliation invariants, `BEFORE UPDATE` snapshot immutability triggers (`001` + `005` publication-state exception), lowercase trimmed email uniqueness triggers, nullable `report_id` partial unique indexes (`003`, `006`), and unique email idempotency keys (`004`).
- **Session Ownership, Public Sharing, PDF & Alerts**:
  - `POST /api/reports`: Recomputes financials server-side, sets `HttpOnly`/`SameSite=lax` `tokenwise_sid`, stores immutable snapshots.
  - `POST /api/reports/[publicId]/publish`: Owner-only explicit consent toggle; unpublished IDs return `404` on `/reports/[publicId]`, `/api/reports/[publicId]`, and `/opengraph-image`.
  - `GET /api/reports/[publicId]/pdf`: Real binary multi-page PDF via `pdf-lib` protected by ownership check for private reports.
  - `POST /api/leads`: Owner check, Redis multi-key rate limits (IP, recipient, report), Postgres lead deduplication, idempotent email reservation, and HTML-escaped Resend templates (`src/lib/email-service.ts`).
  - `POST /api/price-alerts` & `/unsubscribe`: Consent-checked subscriptions with SHA-256 hashed unsubscribe tokens and non-mutating `GET` + explicit `POST` confirmation unsubscribe. Automated scheduled monitoring is explicitly marked as not yet active.

---

## 9. Automated Testing Evolution (`35 -> 99 -> 117 -> 213 -> 244` Tests)

| Commit | Files Passing | Tests Passing | Key Additions |
|---|---:|---:|---|
| `1916c75` (Phase 1.5) | 3 | **35** | Zod schema boundary tests (25), `localStorage` draft recovery tests (7), `OptimizerWorkspace` DOM integration tests (3) |
| `0186386` (Phase 2.5) | 12 | **99** | Cost-calculation, batch, caching, regression, routing, downgrade suites; registry & form consistency suites; end-to-end optimizer & BusinessCTA UI tests |
| `ce9b35b` (Phase 3) | 15 | **117** | `AIWorkloadIntake` UI integration (3), Gemini schema/error/alias/finishReason suite (7), atomic budget/retry/rollover/fail-closed security suite (7), rounding reconciliation assertions |
| `bb5d208` (Phase 4) | 30 | **213** | 6 Supabase isolation/RLS/repository suites (26), report generation (21), `/api/reports` & `/api/leads` routes (29), session ownership (4), email XSS/Resend (2), public reports/PDF/OG (4), CTA/alerts (7), full customer journey UI (2) |
| `40cb482` (Phase 5) | 31 | **244** | `registry-integrity.test.ts` (4), `financial-reconciliation.test.ts` (25), expanded Groq/context/caching/downgrade regression checks, zero `act(...)` or deprecation warnings, measured V8 coverage (`70.76%` Stmts, `72.14%` Lines) |

---

## 10. Performance Optimization & Actual Lighthouse Evidence

Headless Chrome mobile Lighthouse (`npx lighthouse`) executed against a live production build (`npx next start --port 3005`) on `2026-12-18`:
- **Initial Optimization Audit (`/optimizer`)**: `81` Performance (`820 ms` TBT, `1,234 ms` script evaluation), caused by eager bundling of `AIWorkloadIntake`, `ResultsDashboard`, export/lead components, `optimizePortfolio` call paths, and a redundant mount `useEffect` (`setIsHydrated(true)` + initial idle `setPersistence`) forcing a full client re-render pass.
- **Optimization Applied (`OptimizerWorkspace.tsx`, `CalculateSavingsPanel.tsx`)**:
  - Deferred `AIWorkloadIntake`, `ResultsDashboard`, `LeadCaptureForm`, `PriceAlertForm`, `ShareReportActions`, and `optimizePortfolio` via dynamic imports (`next/dynamic` / `import()`).
  - Replaced `isHydrated` state with `isHydratedRef` / `workloadsRef` and initialized `persistence` directly so empty-storage loads perform zero post-mount React re-renders.
- **Measured Final Mobile Lighthouse Results (`2026-12-18`)**:
  - **`/` (Landing Page)**: **Performance `90`** (`FCP 0.9 s`, `LCP 0.9 s`, `TBT 400 ms`, `CLS 0`), **Accessibility `96`**, **Best Practices `96`**, **SEO `100`**.
  - **`/optimizer` (Workspace)**: **Performance `97`** (`FCP 0.8 s`, `LCP 0.8 s`, `TBT 190 ms`, `CLS 0`), **Accessibility `100`**, **Best Practices `96`**, **SEO `100`**.
  - **`/reports/[publicId]`**: Blocked from live Lighthouse audit until remote schema verification confirms migrations `005`/`006` and a live public report is published.

---

## 11. AI-Assisted Development & Human Verification

AI coding models assisted in scaffolding UI components, generating regression tests, diagnosing API/schema bugs, and updating documentation. Every critical output required strict automated gates (`eslint --max-warnings 0`, `tsc --noEmit`, Vitest, `next build`) and human/repository-level verification, which caught concrete AI failure modes during development:
- Reported integration edits that were never applied to `OptimizerWorkspace.tsx` on disk (resolved cleanly via separate `CalculateSavingsPanel.tsx` and explicit `git diff` verification).
- Type assertions (`as any`) masking discriminated-union errors in AI extraction routes and unawaited async Supabase client calls (removed and fixed strictly).
- Over-constrained Gemini JSON Schema limits causing `400 INVALID_ARGUMENT` at runtime.
- Duplicate (`llama-3.1-70b`) and mis-tiered (`mixtral-8x7b`) Together AI registry records caught by deterministic integrity regression tests.
- CI workflow cache key typos (`${{ hashLock }}-${{ hash }}`) and Lighthouse `/optimizer` TBT regressions caught by running actual CLI verification and headless audits.

---

## 12. Current Project Status (As of 2026-12-18)

- **Codebase, Pricing Registry, Tests & Local Build**: Verified clean (`npm run lint` exit `0`, `npm run typecheck` exit `0`, `npm test` **31/31 files / 244/244 tests** exit `0`, `npm run build` exit `0`, `git diff --check` exit `0`, `.env.local` ignored and untracked).
- **External Services & Artifacts**: Deployed on Vercel at `https://tokenwise-ai-phi.vercel.app/`. Migrations `001`–`004` were live-verified on `2026-12-17`; migrations `005`–`006` were reported applied by the developer (remote schema verification remains pending); Resend custom sender DNS, live deployed Lighthouse checks (including `/reports/[publicId]`), live production endpoint/email verification, 3 genuine customer interviews (`CUSTOMER_CONVERSATIONS.md`), daily hours/Days 4–6 in `BUILD_LOG.md`, `RETRO.md` confirmation, and demo video remain pending manual completion.

---

## 13. Remaining Deployment & Submission Tasks

1. Verify remote schema readiness for [20240101_005_add_report_idempotency.sql](./supabase/migrations/20240101_005_add_report_idempotency.sql) and [20240101_006_subscription_delete_safety.sql](./supabase/migrations/20240101_006_subscription_delete_safety.sql) (previously reported applied by the developer; read-only verification against remote schema remains pending).
2. Complete post-deploy live verification on [https://tokenwise-ai-phi.vercel.app/](https://tokenwise-ai-phi.vercel.app/) (`NEXT_PUBLIC_APP_URL` / `RESEND_FROM_EMAIL` DNS checks, API smoke tests, and incognito `/reports/[publicId]` tests).
3. Run Lighthouse against live `https://tokenwise-ai-phi.vercel.app/`, `/optimizer`, and a published `/reports/[publicId]` route.
4. Conduct and document 3 genuine customer interviews in [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md).
5. Fill actual developer hours worked for `2026-12-16`–`2026-12-18` and record genuine daily diary entries for Days 4–6 (`2026-12-19` to `2026-12-21`) in [BUILD_LOG.md](./BUILD_LOG.md), author [RETRO.md](./RETRO.md), capture at least 3 README screenshots, record the demo video, and verify green remote GitHub Actions CI.

---

## 14. References to Relevant Git Commits & Source Files

- **Commits**: `d8a09c7` (init), `3e42245` (Phase 0 docs), `1916c75` (Phase 1/1.5 UI + 35 tests), `0186386` (Phase 2/2.5 engine + 99 tests), `ce9b35b` (Phase 3 AI + security + 117 tests), `bb5d208` (Phase 4 backend/PDF/OG/alerts + 213 tests), `40cb482` (Phase 5 registry/perf/Vitest repair + 244 tests).
- **Pricing & Cost Engine**: [src/lib/pricing/types.ts](./src/lib/pricing/types.ts), [src/lib/pricing/registry.ts](./src/lib/pricing/registry.ts), [src/lib/cost-engine/optimizer.ts](./src/lib/cost-engine/optimizer.ts), [src/forms/cost-form.schema.ts](./src/forms/cost-form.schema.ts).
- **UI & Optimization Flows**: [src/app/page.tsx](./src/app/page.tsx), [src/app/optimizer/page.tsx](./src/app/optimizer/page.tsx), [src/components/optimizer/OptimizerWorkspace.tsx](./src/components/optimizer/OptimizerWorkspace.tsx), [src/components/optimizer/AIWorkloadIntake.tsx](./src/components/optimizer/AIWorkloadIntake.tsx), [src/components/optimizer/CalculateSavingsPanel.tsx](./src/components/optimizer/CalculateSavingsPanel.tsx).
- **AI, Security, DB & Reports**: [src/app/api/ai/extract-workloads/route.ts](./src/app/api/ai/extract-workloads/route.ts), [src/lib/security/ai-budget.ts](./src/lib/security/ai-budget.ts), [src/lib/security/rate-limit.ts](./src/lib/security/rate-limit.ts), [src/lib/security/session.ts](./src/lib/security/session.ts), [src/lib/supabase-client.ts](./src/lib/supabase-client.ts), [src/lib/reports/report-generation.ts](./src/lib/reports/report-generation.ts), [src/lib/reports/pdf-generator.ts](./src/lib/reports/pdf-generator.ts).
- **Documentation & Verification**: [ARCHITECTURE.md](./ARCHITECTURE.md), [BUILD_LOG.md](./BUILD_LOG.md), [PHASES.md](./PHASES.md), [PRICING_SOURCES.md](./PRICING_SOURCES.md), [PROMPTS.md](./PROMPTS.md), [TESTS.md](./TESTS.md), [FINAL_REPORT.md](./FINAL_REPORT.md), [README.md](./README.md).
