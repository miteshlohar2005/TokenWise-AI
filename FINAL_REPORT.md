# FINAL_REPORT.md — TokenWise AI Phase 5 Production Readiness Report

**Audit Date:** 2026-12-18
**Classification Legend:**
- **IMPLEMENTED AND VERIFIED**: Code changed and verified by actual command execution, automated tests, or live headless browser audit in this session.
- **IMPLEMENTED BUT NOT LIVE-VERIFIED**: Code implemented and covered by unit/integration mocks locally, but live external production verification (e.g., remote DB migrations `005`/`006`, Vercel hosted URL, Resend custom domain delivery) was not executed against remote production infrastructure in this session.
- **BLOCKED**: Requires external manual action, third-party account verification, or user-supplied data (e.g., real customer interviews, Vercel/Supabase/Resend account actions).
- **NOT IMPLEMENTED**: Intentionally not active yet and truthfully disclosed in the UI.

---

## 1. Initial Defects Reproduced

Before making fixes in Phase 5A:
- `npm run lint`: exit code `0`
- `npm run typecheck`: exit code `0`
- `npm run build`: exit code `0`
- `npm test`: exit code `1` (**31 files: 30 passed, 1 failed**; **241 tests: 239 passed, 2 failed**), with `vite-tsconfig-paths` deprecation warning and React `act(...)` stderr warnings.
- **Exact failing test cases (`__tests__/pricing/registry-integrity.test.ts`)**:
  1. Duplicate provider/model combinations (`together` repeated `llama-3.1-70b` across multiple entries; 21 active slots mapped to only 20 unique models).
  2. Incorrect tier assignments (`together` assigned mid-tier `mixtral-8x7b` to `flagship`).
- **Additional Phase 5 audit defects reproduced**:
  - Retired/historical model IDs (`gpt-4o`, `gpt-4o-mini`, `gpt-3.5-turbo`, `claude-3-*`, `gemini-1.5-*`, `mistral-*-2311/2402/2409`, `deepseek-v3/r1/coder-v2`, `mixtral-8x7b`, `llama-3.1-70b`) were mixed into active recommendations and selectors.
  - Anthropic `cachedWritePricePerMillion` values were missing while `cache-write-required` caused caching skips on older models instead of modeling official 5-minute write charges.
  - Existing `lighthouse-report.json` (`localhost:3000/`) and `lighthouse-prod-report.json` (`localhost:3001/`) audited `/` only and did not test `/optimizer`. Initial Phase 5L `/optimizer` mobile Lighthouse score was **81 Performance** (`820 ms` TBT) before performance optimization.
  - `.github/workflows/ci.yml` contained a malformed cache key (`${{ hashLock }}-${{ hash }}`) and ran `npm ci` without `--legacy-peer-deps`.

---

## 2. Exact Files Modified & Created

### Core Source & Infrastructure Modified
- `src/lib/pricing/types.ts` — Extended `PricingRecord`, `ProviderGroup`, and `PricingRegistry` with availability tracking (`active | deprecated | retired`), official `availabilitySourceUrl`, `cachedWritePricePerMillion`, `cacheStoragePricePerMillionPerHour`, `minCacheablePrefixTokens`, `batchAndCachingCombinable`, tiered long-context fields, optional missing-tier limitation notes (`tierLimitationNote`), and separated `historicalModels`.
- `src/lib/pricing/registry.ts` — Replaced mixed/duplicate entries with **19 unique active verified models** across 7 provider groups and separated **17 historical/retired models** into `historicalModels`.
- `src/lib/cost-engine/optimizer.ts` — Added `resolvePricingForRequestLength` (OpenAI `>272k`, Haiku `>100k` long-context tiers), enforced per-model `minCacheablePrefixTokens` (e.g., `4,096` for Gemini implicit caching), skipped caching when hourly storage fees are required, prevented simultaneous stacking when `batchAndCachingCombinable === false` (Groq), validated `maxOutputTokens`, and restricted recommendations strictly to `active` + `verified` models.
- `src/forms/cost-form.schema.ts`, `src/lib/ai/prompts.ts`, `src/lib/ai/extraction-schema.ts`, `src/lib/reports/report-generation.ts` — Synchronized provider/model defaults, Zod enums, Gemini prompt constraints, and server-side report pricing snapshot generation with active verified models.
- `src/components/optimizer/OptimizerWorkspace.tsx`, `src/components/optimizer/CalculateSavingsPanel.tsx`, `src/components/optimizer/AIWorkloadIntake.tsx`, `src/components/landing/HeroPreview.tsx`, `src/components/reports/PublicReportView.tsx`, `src/components/alerts/PriceAlertForm.tsx` — Synchronized UI model labels/defaults, preserved unsupported legacy drafts without silent replacement, disclosed inactive scheduled price-alert monitoring, eliminated redundant mount re-renders, and dynamically code-split `AIWorkloadIntake` and post-calculation panels (`ResultsDashboard`, `LeadCaptureForm`, `PriceAlertForm`, `ShareReportActions`, and `optimizePortfolio` invocation).
- `next.config.js` — Added `Permissions-Policy: camera=(), microphone=(), geolocation=()` header.
- `src/styles/globals.css` — Added `@media (prefers-reduced-motion: reduce)` CSS support.
- `vitest.config.mjs`, `package.json`, `package-lock.json` — Migrated to native Vite `resolve: { tsconfigPaths: true }`, registered `setupFiles: ["./vitest.setup.ts"]`, uninstalled `vite-tsconfig-paths`.
- `.github/workflows/ci.yml` — Fixed cache key to `${{ hashFiles('**/package-lock.json') }}`, added `npm ci --legacy-peer-deps` and `npx next typegen`.

### Test Files Added & Updated
- `vitest.setup.ts` *(created)* — Configures `globalThis.IS_REACT_ACT_ENVIRONMENT = true`, DOM cleanup, and `ResizeObserver` mock.
- `__tests__/pricing/registry-integrity.test.ts` — Preserved original assertions and added unique active coverage and historical separation verification.
- `__tests__/cost-engine/financial-reconciliation.test.ts` *(created)* — Comprehensive cent-exact reconciliation ledger coverage across optimization levers.
- Updated model fixtures & added regression assertions in: `__tests__/pricing/pricing-registry.test.ts`, `__tests__/cost-engine/caching-regression.test.ts`, `__tests__/cost-engine/model-downgrade.test.ts`, `__tests__/ai/extraction-schema-and-gemini.test.ts`, `__tests__/alerts/business-cta-and-price-alerts.test.tsx`, `__tests__/reports/public-reports-pdf-og.test.ts`, `__tests__/components/optimizer-workspace.test.tsx`, `__tests__/components/ai-workload-intake-integration.test.tsx`, `__tests__/components/optimizer-integration.test.tsx`, `__tests__/components/customer-journey-integration.test.tsx`, `__tests__/lib/reports/report-generation.test.ts`.

### Documentation Updated / Created
- `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `TESTS.md`, `ARCHITECTURE.md`, `README.md`, `PHASES.md`, `BUILD_LOG.md`, `LANDING_COPY.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `CUSTOMER_CONVERSATIONS.md`, `FINAL_REPORT.md` *(created)*.

---

## 3. Unique Active Model Count — **IMPLEMENTED AND VERIFIED**

- **19** unique active verified models (`pricingRegistry.getActiveModels().length === 19`, zero duplicates).

---

## 4. Historical Model Count — **IMPLEMENTED AND VERIFIED**

- **17** historical/deprecated/retired models stored separately in `pricingRegistry.historicalModels` and excluded from `getModel()`, `getActiveModels()`, dropdown selectors, and optimizer recommendations.

---

## 5. Provider-Wise Model Count — **IMPLEMENTED AND VERIFIED**

| Provider Group | Flagship | Mid-Tier | Economical | Active Total | Tier Limitation |
|---|---|---|---|---|---|
| `openai` | 1 | 1 | 1 | **3** | None |
| `anthropic` | 1 | 1 | 1 | **3** | None |
| `google-gemini` | 1 | 1 | 1 | **3** | None |
| `mistral` | 1 | 1 | 1 | **3** | None |
| `deepseek` | 1 | 1 | 0 | **2** | API exposes 2 active models only; economical omitted rather than fabricated |
| `groq` | 1 | 1 | 0 | **2** | Self-serve production exposes 2 GPT-OSS models; Llama Enterprise / Qwen3.8 Preview excluded |
| `together` | 1 | 1 | 1 | **3** | Distinct serverless models; duplicate `llama-3.1-70b` removed |
| **Total** | **7** | **7** | **5** | **19** | All 7 provider groups verified with zero duplicates |

---

## 6. Complete Active Model Table With Official IDs & Prices — **IMPLEMENTED AND VERIFIED**

| Provider | Exact Model ID | Tier | Input ($/M) | Output ($/M) | Cache Read ($/M) | Cache Write ($/M) | Batch In/Out ($/M) | Context |
|---|---|---|---|---|---|---|---|---|
| OpenAI | `gpt-6.3-astra` | flagship | 8.00 | 40.00 | 0.40 | 0 | 4.00 / 20.00 | 1,050,000 |
| OpenAI | `gpt-6.2-sol` | mid-tier | 2.00 | 10.00 | 0.10 | 0 | 1.00 / 5.00 | 1,050,000 |
| OpenAI | `gpt-6-luna` | economical | 0.10 | 0.50 | 0.01 | 0 | 0.05 / 0.25 | 1,050,000 |
| Anthropic | `claude-opus-5-5` | flagship | 4.00 | 20.00 | 0.20 | 5.00 | 2.00 / 10.00 | 1,000,000 |
| Anthropic | `claude-sonnet-5-5` | mid-tier | 2.00 | 10.00 | 0.10 | 2.50 | 1.00 / 5.00 | 1,000,000 |
| Anthropic | `claude-haiku-5-5` | economical | 0.10 | 0.50 | 0.01 | 0.125 | 0.05 / 0.25 | 1,000,000 |
| Google Gemini | `gemini-4-hydrogen` | flagship | 1.50 | 7.50 | 0.075 | 0 (implicit) | 0.75 / 3.75 | 1,048,576 |
| Google Gemini | `gemini-3.8-flash` | mid-tier | 0.75 | 3.75 | 0.075 | 0 (implicit) | 0.375 / 1.875 | 1,048,576 |
| Google Gemini | `gemini-3.1-flash-lite` | economical | 0.25 | 1.50 | 0.025 | 0 (implicit) | 0.125 / 0.75 | 1,048,576 |
| Mistral AI | `mistral-large-latest` | flagship | 0.70 | 2.10 | 0.07 | 0 | 0.35 / 1.05 | 1,000,000 |
| Mistral AI | `mistral-small-latest` | mid-tier | 0.15 | 0.60 | N/A | N/A | 0.075 / 0.30 | 256,000 |
| Mistral AI | `ministral-8b-latest` | economical | 0.15 | 0.15 | N/A | N/A | 0.075 / 0.075 | 256,000 |
| DeepSeek | `deepseek-v4-pro` | flagship | 0.66 | 1.98 | 0.022 | 0 | N/A | 1,000,000 |
| DeepSeek | `deepseek-flash` | mid-tier | 0.15 | 0.60 | 0.003 | 0 | N/A | 1,000,000 |
| Groq | `openai/gpt-oss-120b` | flagship | 0.33 | 0.71 | 0.17 | 0 | 0.165 / 0.355 | 131,072 |
| Groq | `openai/gpt-oss-20b` | mid-tier | 0.17 | 0.36 | 0.09 | 0 | 0.085 / 0.18 | 131,072 |
| Together AI | `Qwen/Qwen4-Max` | flagship | 1.425 | 4.275 | 0.07125 | 0 | N/A | 1,000,000 |
| Together AI | `deepseek-ai/DeepSeek-V4.1-Flash` | mid-tier | 0.30 | 1.20 | 0.006 | 0 | N/A | 1,000,000 |
| Together AI | `Qwen/Qwen3.5-9B` | economical | 0.17 | 0.25 | N/A | N/A | N/A | 262,144 |

---

## 7. Official Source URLs & Actual Verification Dates — **IMPLEMENTED AND VERIFIED**

All active entries verified against official vendor docs on **2026-12-18**:
- OpenAI: `https://platform.openai.com/docs/pricing` & `https://platform.openai.com/docs/models`
- Anthropic: `https://platform.claude.com/docs/en/about-claude/pricing` & `https://platform.claude.com/docs/en/models/overview`
- Google Gemini: `https://ai.google.dev/gemini-api/docs/pricing` & `https://ai.google.dev/gemini-api/docs/models`
- Mistral AI: `https://docs.mistral.ai/` & `https://docs.mistral.ai/getting-started/models/`
- DeepSeek: `https://api-docs.deepseek.com/quick_start/pricing`
- Groq: `https://groq.com/pricing` & `https://console.groq.com/docs/models`
- Together AI: `https://docs.together.ai/docs/serverless-models`

---

## 8. Remaining Unverified or Unavailable Models & Features — **BLOCKED / DISCLOSED**

- **DeepSeek economical tier**: Only 2 active API models verified (`deepseek-v4-pro`, `deepseek-flash`). Economical tier remains unset rather than fabricating a 3rd model.
- **Groq economical tier & Enterprise Llama models**: Llama production models on Groq moved to Enterprise Contact Sales pricing; Qwen3.8 is Preview. Only `openai/gpt-oss-120b` and `openai/gpt-oss-20b` are active self-serve production entries.
- **Scheduled automated price-alert monitor cron**: **NOT IMPLEMENTED** — subscriptions and snapshot comparison logic exist, and `PriceAlertForm.tsx` explicitly discloses that automated scheduled monitoring is not yet active.

---

## 9. Financial Calculation Corrections — **IMPLEMENTED AND VERIFIED**

- Implemented `resolvePricingForRequestLength` for OpenAI `>272k` input token tiers and Anthropic `claude-haiku-5-5` `>100k` long-context tiers.
- Enforced per-model `minCacheablePrefixTokens` (`4,096` for Gemini implicit caching, `64` for Mistral Large 4, `1,024` for OpenAI/Anthropic/DeepSeek/Groq/Together).
- Added explicit 5-minute TTL Anthropic `cachedWritePricePerMillion` handling alongside cache reads, plus hourly cache-storage skip guard (`cacheStoragePricePerMillionPerHour > 0`).
- Prevented illegal simultaneous stacking of prompt caching and batch pricing on Groq (`batchAndCachingCombinable: false`), choosing the single larger verified reduction and logging why stacking is skipped.
- Enforced `maxOutputTokens` validation and active/verified-only filtering in `findAlternativeModels`, never recommending costlier or retired alternatives.
- Kept exact cent reconciliation (`baseline - optimized === monthlySavings`, incremental sum === total monthly savings) via `allocateCentsExactly`.

---

## 10. Test Configuration Corrections — **IMPLEMENTED AND VERIFIED**

- Replaced deprecated `vite-tsconfig-paths` plugin in `vitest.config.mjs` with native Vite `resolve: { tsconfigPaths: true }` and removed `vite-tsconfig-paths` from `package.json` and `package-lock.json`.
- Created and registered `vitest.setup.ts` (`setupFiles: ["./vitest.setup.ts"]`), configured `globalThis.IS_REACT_ACT_ENVIRONMENT = true`, DOM cleanup, and `ResizeObserver` mock.
- Eliminated all React `act(...)` warnings in UI integration tests using deterministic async `act`-wrapped waiting for dynamic chunk resolution (`next/dynamic`) without suppressing `console.error`.

---

## 11. Actual Test Results — **IMPLEMENTED AND VERIFIED**

- Targeted registry integrity (`npx vitest run __tests__/pricing/registry-integrity.test.ts --coverage.enabled=false`): **4 passed (4)**, exit code `0`.
- Full test suite (`npm test`): **31 passed (31) test files, 244 passed (244) tests**, exit code `0`, zero warnings.
- Measured V8 coverage across `src/`: **70.76% Statements**, **59.36% Branches**, **71.84% Functions**, **72.14% Lines**.

---

## 12. Actual Lint, Typecheck & Build Results — **IMPLEMENTED AND VERIFIED**

Verified at the end of Phase 5M:
- `npm run lint`: **0 errors, 0 warnings**, exit code `0`
- `npm run typecheck`: **0 errors**, exit code `0`
- `npm run build` (`next build` + Next.js TypeScript pass): **exit code `0`** across all 14 routes (`/`, `/optimizer`, `/costs/form`, `/reports/[publicId]`, `/reports/[publicId]/opengraph-image`, `/unsubscribe`, `/api/ai/extract-workloads`, `/api/leads`, `/api/price-alerts`, `/api/price-alerts/unsubscribe`, `/api/reports`, `/api/reports/[publicId]`, `/api/reports/[publicId]/pdf`, `/api/reports/[publicId]/publish`)
- Post-build `npm run lint`: **0 errors, 0 warnings**, exit code `0`

---

## 13. Security Verification Results — **IMPLEMENTED AND VERIFIED**

- All privileged routes enforce Zod validation, request size bounds, Fail-Closed Redis Lua rate limits (`client-ip.ts` proxy header hardening), and server-only Supabase/Redis/Gemini/Resend credentials (`server-only` package + `.env.local` ignored and untracked).
- `$5/UTC-day` atomic AI budget cap in Redis accounts for concurrent reservations, retries, `thoughtsTokenCount`, uncertain upstream billing, and UTC midnight rollover.
- Private reports are enforced via signed `HttpOnly`/`SameSite=lax` session cookies (`SESSION_SECRET` / HMAC-SHA256) and DB default-deny RLS (`service_role` only).
- Added `Permissions-Policy: camera=(), microphone=(), geolocation=()` alongside CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy` in `next.config.js`.
- Price-alert unsubscribe uses SHA-256 token hashes and non-mutating `GET` + explicit confirmation `POST`.

---

## 14. Business Document Word Counts & Status — **IMPLEMENTED / BLOCKED**

| Document | Word Count | Target Range / Rule | Status |
|---|---|---|---|
| `GTM.md` | **639** words | 300–700 words | **IMPLEMENTED AND VERIFIED** |
| `UNIT_ECONOMICS.md` | **398** words | 300–700 words | **IMPLEMENTED AND VERIFIED** |
| `METRICS.md` | **369** words | 200–500 words | **IMPLEMENTED AND VERIFIED** |
| `LANDING_COPY.md` | **377** words | Headline `4w <= 10w`, Subheadline `18w <= 25w`, 5 FAQs, mock proof labeled | **IMPLEMENTED AND VERIFIED** |
| `CUSTOMER_CONVERSATIONS.md` | **575** words | Templates & outreach messages present; 0 fabricated interviews | **BLOCKED** (requires 3 real user interviews from owner) |

---

## 15. Lighthouse Verification Results — **IMPLEMENTED AND VERIFIED**

Executed via headless Chrome Lighthouse (`npx lighthouse`) against live `npx next start --port 3005` (`2026-12-18`):
- **Landing page (`http://localhost:3005/`)**: **Performance 90** (FCP `0.9 s`, LCP `0.9 s`, TBT `400 ms`, CLS `0`), **Accessibility 96**, **Best Practices 96**, **SEO 100**. (**IMPLEMENTED AND VERIFIED**)
- **Optimizer (`http://localhost:3005/optimizer`)**: **Performance 97** (FCP `0.8 s`, LCP `0.8 s`, TBT `190 ms`, CLS `0`), **Accessibility 100**, **Best Practices 96**, **SEO 100**. (**IMPLEMENTED AND VERIFIED**)
- **Public report (`/reports/[publicId]`)**: **BLOCKED** from live Lighthouse production audit until remote schema verification confirms migrations `005`/`006` and a live report is saved & published on `https://tokenwise-ai-phi.vercel.app/`.

---

## 16. Vercel Deployment & Environment Variables — **DEPLOYED (POST-DEPLOY LIVE CHECKS PENDING)**

Deployed URL: `https://tokenwise-ai-phi.vercel.app/`

Actual environment variables read from `.env.example` & runtime code:

### Required in Vercel Production
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `SUPABASE_SECRET_KEY` — Server-only Supabase secret key (must never use `NEXT_PUBLIC_`)
- `SESSION_SECRET` — Dedicated HMAC signing secret (`>= 16` chars recommended)
- `NEXT_PUBLIC_APP_URL` / `APP_BASE_URL` — Canonical deployed origin (`https://...`) for OG/metadata/email links

### Required for AI Extraction ("Describe with AI") & Distributed Rate Limiting
- `GEMINI_API_KEY`, `GEMINI_MODEL`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

### Required for Transactional Email Delivery
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (must be on a verified Resend sending domain), `RESEND_REPLY_TO_EMAIL`

### Optional / Guardrail Configuration
- `AI_DAILY_BUDGET_USD` (`5`), `LLM_DAILY_SPEND_CAP_USD` (`5`), `AI_MAX_INPUT_CHARS` (`4000`), `AI_MAX_OUTPUT_TOKENS` (`2048`), `AI_REQUEST_TIMEOUT_MS` (`25000`), `AI_RATE_LIMIT_REQUESTS` (`5`), `AI_RATE_LIMIT_WINDOW_SECONDS` (`60`)
- `TRUST_PROXY_HEADERS` (`false` — `VERCEL=1` trusts `x-vercel-forwarded-for` automatically), `RATE_LIMIT_SALT`
- `NEXT_PUBLIC_METERLINE_BOOKING_URL` (optional consultation destination for `> $1,000/month` savings CTA)

---

## 17. Remaining Manual Actions Required From User — **BLOCKED**

1. **Verify Remote Supabase Schema State**: Read-only verify that [supabase/migrations/20240101_005_add_report_idempotency.sql](file:///c:/Users/lohar/Desktop/TokenWise%20AI/supabase/migrations/20240101_005_add_report_idempotency.sql) and [supabase/migrations/20240101_006_subscription_delete_safety.sql](file:///c:/Users/lohar/Desktop/TokenWise%20AI/supabase/migrations/20240101_006_subscription_delete_safety.sql) (previously reported applied by the developer) match expected columns/triggers in Supabase rather than blindly reapplying them.
2. **Post-Deploy Vercel Live Verification**: Verify all production env vars on [https://tokenwise-ai-phi.vercel.app/](https://tokenwise-ai-phi.vercel.app/) and run smoke checks for AI extraction, report save, lead email delivery, and incognito public sharing.
3. **Verify Resend Custom Sender Domain**: Complete DNS verification for `RESEND_FROM_EMAIL` before sending production emails beyond sandbox recipients.
4. **Live Public Report Lighthouse Check**: Once remote schema verification passes and a live report is published, run `npx lighthouse https://tokenwise-ai-phi.vercel.app/reports/<publicId> --only-categories=performance,accessibility,best-practices` (plus deployed `/` and `/optimizer`).
5. **Customer Interviews & Submission Assets**: Conduct 3 real customer interviews (`CUSTOMER_CONVERSATIONS.md`), capture 3 README screenshots, and record the demo video before final Phase 6 submission.
