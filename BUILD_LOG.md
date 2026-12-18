# BUILD_LOG.md — Daily Developer Diary

> **Diary Notice:** Today is **2026-12-18** (Day 3). Entries strictly follow actual Git commits and recorded development work across December 16–18. Working hours were not logged during coding and must be entered manually by the developer (`[Developer to provide actual hours]`). Days 4–6 (`2026-12-19` to `2026-12-21`) are omitted because those calendar dates have not yet occurred.

---

## Day 1 — 2026-12-16

**Hours worked:** [Developer to provide actual hours]

**Shipped today:**
- Initialized the repository (`d8a09c7`) and authored Phase 0 planning/architecture specifications (`3e42245`: `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `FOLDER_STRUCTURE.md`, `PHASES.md`, `RULES.md`).
- Delivered the Phase 1/1.5 Next.js 16.5 application, Tailwind CSS v4 `@theme` design system, responsive 11-section landing page (`/`), 9-field grouped `/optimizer` workspace (`OptimizerWorkspace.tsx`, `WorkloadCard.tsx`), versioned `localStorage` draft persistence (`tokenwise-ai:workload-draft:v1`), customer-facing copy cleanup, and 35 tests across 3 files (`1916c75`).
- Shipped the Phase 2/2.5 deterministic optimization engine (`src/lib/cost-engine/optimizer.ts`, `src/lib/pricing/registry.ts`), `CalculateSavingsPanel.tsx` integration, `ResultsDashboard` components, compact token formatting (`formatCompactTokenCount`: `1K`/`1M`/`2.5B`), and 99 passing tests across 12 files (`0186386`).
- Shipped Phase 3 live AI workload extraction (`POST /api/ai/extract-workloads`, `@google/genai`, `AIWorkloadIntake.tsx`), Upstash Redis REST / `ioredis` adapter, atomic Lua rate limiting (`client-ip.ts` proxy header hardening), `$5/UTC-day` atomic budget reservations (`ai-budget.ts`), and largest-remainder integer-cent ledger allocation (`allocateCentsExactly`) -> 117 tests passing across 15 files (`ce9b35b`).

**Learned:**
- Next.js 16 ESLint/TypeScript integration required flat ESLint rules (`@typescript-eslint/no-unused-vars`), removing an errant `jsxImportSource: "@mui/material"` setting, switching to Tailwind v4 `@import "tailwindcss"` + `@theme` CSS variables, and setting `data-scroll-behavior="smooth"` on `<html>` to eliminate the `missing-data-scroll-behavior` runtime dev-overlay warning.
- Wrapping `#model` in React Hook Form `<Controller>` and using `skipNextSaveRef` prevented provider-change `<select>` desynchronization and stopped mount restoration from immediately overwriting `"Draft restored"` timestamps or re-persisting defaults after reset.
- Isolating financial calculation triggers into `CalculateSavingsPanel.tsx` and excluding unsupported integer/array bounds from Gemini's `responseJsonSchema` (while enforcing strict validation server-side via Zod) resolved integration regressions and schema-state errors reliably.

**Stuck on:**
- Prior partial integration attempts left `OptimizerWorkspace.tsx` unmodified while reporting completion, requiring explicit `git diff` verification and extraction of `CalculateSavingsPanel.tsx`.
- Live AI extraction failed initially with `HTTP 502` because Gemini rejected `minimum`/`maximum`/`minItems`/`maxItems` constraints inside `responseJsonSchema` (`400 INVALID_ARGUMENT: too many states for serving`) and returned mixed-case enum aliases.
- Automated Chrome DevTools browser inspection was blocked (`DevToolsActivePort` missing on the host), leaving multi-viewport screenshots reliant on manual browser verification; live tests also surfaced a one-cent rounding mismatch fixed via integer-cent reconciliation and an unmigrated initial Supabase probe (`PGRST205` with `SUPABASE_SERVICE_ROLE_KEY` needing `SUPABASE_SECRET_KEY`).

**Tomorrow:**
- Complete Supabase database schema setup, live table verification, and Phase 4 backend persistence, transactional email, public reports, PDF export, Open Graph images, and price alert flows.

---

## Day 2 — 2026-12-17

**Hours worked:** [Developer to provide actual hours]

**Shipped today:**
- Fixed `server-only` isolation across `src/lib/supabase-client.ts` and all 4 repositories using `SUPABASE_SECRET_KEY` exclusively with browser session persistence disabled, strict default-deny RLS (`PUBLIC, anon, authenticated` revoked; `service_role` only), and immutability / monetary / email-normalization triggers in migrations `001`–`004`. Verified live connectivity and all 4 remote Supabase tables (`optimization_reports`, `leads`, `price_alert_subscriptions`, `email_deliveries`).
- Shipped Phase 4.2–4.8 (`bb5d208`): HMAC-SHA256 `HttpOnly` anonymous session cookies (`tokenwise_sid`), recursive canonical SHA-256 workload and pricing fingerprints (`canonical-serializer.ts`), session-scoped idempotent `POST /api/reports` (`201`/`200`/`409`), lead capture & Resend HTML-escaped transactional email delivery (`POST /api/leads`, `LeadCaptureForm.tsx`, `email-service.ts`), owner-consented public publication & nested-allowlisted `/reports/[publicId]` pages, real multi-page `pdf-lib` binary PDF downloads, dynamic `1200x630` PNG Open Graph images, social sharing (`ShareReportActions.tsx`), savings threshold `BusinessCTA` (`>$1,000` / `<$50` / `$50–$1,000`), and SHA-256 token price alert subscriptions + safe non-mutating `GET` / confirmation `POST` unsubscribe endpoints (`/api/price-alerts`, `/api/price-alerts/unsubscribe`, `/unsubscribe`).
- Created migrations `20240101_005_add_report_idempotency.sql` and `20240101_006_subscription_delete_safety.sql` (reported applied by developer; remote schema verification pending) and expanded automated tests to **213 tests across 30 suites**.

**Learned:**
- Anonymous browser retries against `POST /api/reports` initially produced duplicate database rows (`77730797-...` and `3b560460-...`) whenever the page refreshed and regenerated UUIDs; pairing `(session_id_hash, idempotency_key)` with canonical workload and pricing fingerprints ensures matching retries reuse the existing report while payload mismatches return `HTTP 409`.
- Relying on application-level `existsByEmail` checks fails under concurrency; enforcing partial unique indexes in PostgreSQL (`(report_id, lower(email))` and nullable `WHERE report_id IS NULL` / `IS NOT NULL`) eliminates race-condition duplicates atomically.

**Stuck on:**
- Previous Phase 4 handoff left 17 TypeScript errors and 11 ESLint issues across 5 files (`leads/route.ts` calling `.from()` directly on an async client factory, unawaited `Promise<ArrayBuffer>` in SHA-256 hashing, `as any` casts, Resend SDK `replyTo` vs `reply_to`, unused `OperationId` state) that had to be repaired before `next build` passed cleanly.
- External production verification remained blocked without a custom verified `RESEND_FROM_EMAIL` sending domain, configured Vercel production environment variables, and remote confirmation of migrations `005`–`006`.

**Tomorrow:**
- Audit and repair Phase 5 production readiness gaps: pricing registry duplicates and retired models, Vitest deprecation/React `act(...)` warnings, financial edge cases, CI workflow errors, and Lighthouse mobile performance bottlenecks.

---

## Day 3 — 2026-12-18

**Hours worked:** [Developer to provide actual hours]

**Shipped today:**
- Fixed both intentional failures in `__tests__/pricing/registry-integrity.test.ts` and modernized `src/lib/pricing/registry.ts` against official `2026-12-18` vendor docs (`40cb482`): **19 unique active verified models** across 7 providers (zero duplicates) and **17 historical/retired models** separated into `historicalModels` while keeping legacy draft recovery intact without silent substitution. Disclosed DeepSeek (2 active API models) and Groq (2 self-serve production GPT-OSS models) tier limitations honestly instead of fabricating a third tier.
- Hardened `src/lib/cost-engine/optimizer.ts` for long-context request pricing (`>272k` OpenAI, `>100k` Haiku 5.5), per-model `minCacheablePrefixTokens` (`4,096` for Gemini implicit caching, `64` for Mistral Large 4), 5m Anthropic `cachedWritePricePerMillion`, hourly storage-fee skips, non-stackable Groq batch/caching exclusion, and `maxOutputTokens` checks.
- Migrated `vitest.config.mjs` to native Vite `resolve: { tsconfigPaths: true }`, uninstalled `vite-tsconfig-paths`, created `vitest.setup.ts` (`IS_REACT_ACT_ENVIRONMENT = true`), added `__tests__/cost-engine/financial-reconciliation.test.ts`, and resolved dynamic UI `act(...)` timing cleanly -> **244 tests passing across 31 suites** (`70.76%` Statements, `59.36%` Branches, `71.84%` Functions, `72.14%` Lines).
- Added `Permissions-Policy` header (`next.config.js`), `@media (prefers-reduced-motion: reduce)` (`globals.css`), fixed broken `.github/workflows/ci.yml` cache key, and improved live headless mobile Lighthouse performance on `/optimizer` from **81 (`820 ms` TBT)** to **97 (`190 ms` TBT)** via `next/dynamic` code splitting and eliminating mount re-renders (`/` scored **90 Perf / 96 A11y / 96 BP / 100 SEO**).
- Created technical [DEVLOG.md](./DEVLOG.md) and performed full Phase 5 & submission documentation repairs (`FINAL_REPORT.md`, `RETRO.md`, `METRICS.md`, `README.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and supporting docs).

**Learned:**
- Hydrating heavy dynamic workspaces with mount-time `setIsHydrated(true)` state flips and eager `AIWorkloadIntake` / `ResultsDashboard` / `optimizePortfolio` imports added `600 ms+` to mobile main-thread blocking time (`TBT`) under 4x CPU throttling; `useRef` hydration flags + `next/dynamic` deferred loading restored sub-200ms TBT without losing SSR HTML (`0.8 s` FCP/LCP).
- Mixing historical models (`gpt-4o`, `gemini-1.5-*`, `claude-3-*`) into the same registry array as active offerings causes both stale dropdown choices and accidental recommendation leaks; separating `historicalModels` solves legacy draft compatibility cleanly.

**Stuck on:**
- External manual submission blockers remain outside local codebase control: verifying remote schema state for migrations `005`–`006`, Vercel production deployment + custom Resend sender domain DNS, live Lighthouse audit of a published `/reports/[publicId]` page, recording 3 real customer interviews in `CUSTOMER_CONVERSATIONS.md`, capturing 3 screenshots + demo video, and manually confirming developer working hours + retrospective ratings.

**Tomorrow (2026-12-19 to 2026-12-21 upcoming):**
- Fill actual developer hours for Days 1–3 (`2026-12-16`–`2026-12-18`), verify remote Supabase schema state for migrations `005`–`006`, deploy to Vercel, capture README screenshots and demo video, conduct 3 genuine customer interviews, and log authentic Day 4–6 diary entries on Dec 19–21.
