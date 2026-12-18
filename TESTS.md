# TESTS.md — Test Coverage Documentation

## Overview
This project uses **Vitest** as the test runner with **jsdom** and `react-dom/client` (`act`) for UI integration tests. All unit, cost-engine, UI, security, and Supabase database tests are deterministic and execute against the production schemas, storage helpers, pricing registry, security modules, optimization engine, and repository contracts.

## Test Directory Structure

```text
__tests__/
  ai/
    extraction-schema-and-gemini.test.ts         # Gemini JSON Schema subset, alias normalization, finishReason, 400 error & thoughtsTokenCount (7 tests)
  alerts/
    business-cta-and-price-alerts.test.tsx       # CTA thresholds (0/49.99/50/1000/1000.01), consent, duplicate prevention, snapshot diff & safe unsubscribe (7 tests)
  api/
    leads.route.test.ts                          # Lead validation, fail-closed Redis, multi-key rate limits, owner check, dedup, Resend acceptance & retry (6 tests)
    reports.route.test.ts                        # POST /api/reports validation, rate limiting, financial checks, concurrency, idempotency (23 tests)
  components/
    ai-workload-intake-integration.test.tsx       # Manual/AI mode tabs, indicator badges, confirm-to-portfolio & reload persistence (3 tests)
    customer-journey-integration.test.tsx        # Calculate -> Save -> PDF -> Consent Publish -> Share -> Lead Capture UI integration (2 tests)
    optimizer-integration.test.tsx               # End-to-end optimizer UI, engine, CTA, and unsupported-model recovery (4 tests)
    optimizer-workspace.test.tsx                 # Workspace copy, provider/model sync, persistence, and reset flow (3 tests)
  cost-engine/
    batch-processing.test.ts                     # Batch eligibility and missing batch rate behavior (5 tests)
    caching-regression.test.ts                   # Cache-write overhead, unknown write fees, min prefix, precision, 80/20 routing, cent reconciliation, Groq mutual exclusion (12 tests)
    caching.test.ts                              # Prompt caching calculations (3 tests)
    cost-calculation.test.ts                     # Token, cost-per-million, annual, rounding, suitability, context window (21 tests)
    financial-reconciliation.test.ts             # Canonical financial ledger reconciliation & zero drift tests (25 tests)
    model-downgrade.test.ts                      # Quality-constrained downgrade logic (6 tests)
    routing.test.ts                              # Traffic split routing calculations (5 tests)
  forms/
    cost-form.test.ts                            # Zod workload form validation and boundary cases (25 tests)
  lib/
    email-service.test.ts                        # HTML XSS escaping, plain-text readability, Resend replyTo & idempotencyKey, error propagation (2 tests)
    reports/
      report-generation.test.ts                  # Report generation service: valid/invalid workloads, financial reconciliation, pricing snapshots, idempotency, DB failures (21 tests)
    storage.test.ts                              # Versioned localStorage draft persistence and corruption fallback (7 tests)
  pricing/
    pricing-registry.test.ts                     # Provider groups, active vs historical model lookups, verification metadata, context window checks (6 tests)
    registry-form-consistency.test.ts            # Schema/registry sync, retired model exclusion, saved-workload preservation (6 tests)
    registry-integrity.test.ts                   # Strict provider/model uniqueness, correct tier assignments, zero duplicates (4 tests)
  reports/
    public-reports-pdf-og.test.ts                # Nested allowlist exclusion, publish ownership, 404 unpublished, pdf-lib PDF generation, metadata & OG PNG (4 tests)
  security/
    ai-budget-and-rate-limit.test.ts             # Atomic concurrent budget reservations, exhaustion, retries, timeout uncertainty, idempotent settlement, UTC rollover, Redis fail-closed & spoof-resistant rate limit (7 tests)
    session-ownership.test.ts                    # Signed HttpOnly sessions, canonical SHA-256 fingerprints, session-scoped POST /api/reports & 409 conflicts (4 tests)
  supabase/
    environment.test.ts                          # NEXT_PUBLIC_SUPABASE_URL & exclusive SUPABASE_SECRET_KEY validation (5 tests)
    supabase-client.test.ts                      # Next.js server-only guard, no-session client config, health vs schema status & SQL RLS checks (5 tests)
    reports-repository.test.ts                   # Allowlisted public projection, ordering, financial reconciliation, immutability & DB errors (5 tests)
    leads-repository.test.ts                     # Email normalization, concurrent duplicate rejection (23505), report scoping & DB errors (4 tests)
    price-alert-subscriptions-repository.test.ts # Nullable report_id uniqueness (global vs scoped), SHA-256 token validation & DB errors (3 tests)
    email-deliveries-repository.test.ts          # Unique idempotency_key conflict handling, createIdempotent, attempt_count persistence & DB errors (4 tests)
```

## Test Execution

```bash
# Run all tests
npm test

# Run targeted suites
npx vitest run __tests__/supabase/
npx vitest run __tests__/security/ai-budget-and-rate-limit.test.ts
npx vitest run __tests__/ai/extraction-schema-and-gemini.test.ts
npx vitest run __tests__/cost-engine/caching-regression.test.ts
npx vitest run __tests__/pricing/registry-form-consistency.test.ts
npx vitest run __tests__/lib/reports/report-generation.test.ts
npx vitest run __tests__/api/reports.route.test.ts

# Run tests in watch mode
npm run test:watch
```

## Coverage Summary

- **Schema & Validation**: `__tests__/forms/cost-form.test.ts` (25 tests)
- **Storage & Persistence**: `__tests__/lib/storage.test.ts` (7 tests)
- **Pricing Registry, Integrity & Form Synchronization**: `__tests__/pricing/*.test.ts` (16 tests across 3 files)
- **Deterministic Cost Engine & Rounding Reconciliation**: `__tests__/cost-engine/*.test.ts` (77 tests across 7 files)
- **AI Extraction Schema & Gemini Error Handling**: `__tests__/ai/extraction-schema-and-gemini.test.ts` (7 tests)
- **Security, Atomic Budget, Ownership & Rate Limiting**: `__tests__/security/*.test.ts` (11 tests across 2 files)
- **UI & End-to-End Optimizer Integration**: `__tests__/components/*.test.tsx` (12 tests across 4 files)
- **Phase 4.1 Supabase Isolation, SQL Security & Repositories**: `__tests__/supabase/*.test.ts` (26 tests across 6 files)
- **Phase 4.2–4.8 Report Generation, Routes, Email, Alerts & Public Reports**: `__tests__/lib/` (23 tests), `__tests__/api/` (29 tests), `__tests__/alerts/` (7 tests), `__tests__/reports/` (4 tests)
- **Total**: **31 test files, 244 automated tests passing** (Vitest 5 native `resolve.tsconfigPaths: true` + `vitest.setup.ts` with `IS_REACT_ACT_ENVIRONMENT = true`)
