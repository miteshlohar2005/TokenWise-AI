# TESTS.md — Test Coverage Documentation

## Overview
This project uses **Vitest** as the test runner with **jsdom** and `react-dom/client` (`act`) for UI integration tests. All tests are deterministic, reproducible, and run against actual production schemas, storage helpers, pricing registry data, and optimization functions.

## Test Directory Structure

```text
__tests__/
  components/
    optimizer-integration.test.tsx    # End-to-end optimizer UI, engine, CTA, and unsupported-model recovery (4 tests)
    optimizer-workspace.test.tsx      # Workspace copy, provider/model sync, persistence, and reset flow (3 tests)
  cost-engine/
    batch-processing.test.ts          # Batch eligibility and missing batch rate behavior (5 tests)
    caching-regression.test.ts        # Cache-write overhead, unknown write fees, 1,024-token min, precision, reconciliation (9 tests)
    caching.test.ts                   # Prompt caching calculations (3 tests)
    cost-calculation.test.ts          # Token, cost-per-million, annual, rounding, suitability, context window (21 tests)
    model-downgrade.test.ts           # Quality-constrained downgrade logic (6 tests)
    routing.test.ts                   # Traffic split routing calculations (5 tests)
  forms/
    cost-form.test.ts                 # Zod workload form validation and boundary cases (25 tests)
  lib/
    storage.test.ts                   # Versioned localStorage draft persistence and corruption fallback (7 tests)
  pricing/
    pricing-registry.test.ts          # Provider groups, verification metadata, context window checks (5 tests)
    registry-form-consistency.test.ts # Schema/registry sync, retired model exclusion, saved-workload preservation (6 tests)
```

## Test Execution

```bash
# Run all tests
npm test

# Run targeted regression suite
npx vitest run __tests__/cost-engine/caching-regression.test.ts
npx vitest run __tests__/pricing/registry-form-consistency.test.ts

# Run tests in watch mode
npm run test:watch
```

## Coverage Summary

- **Schema & Validation**: `__tests__/forms/cost-form.test.ts` (25 tests)
- **Storage & Persistence**: `__tests__/lib/storage.test.ts` (7 tests)
- **Pricing Registry & Form Synchronization**: `__tests__/pricing/pricing-registry.test.ts` (5 tests) + `__tests__/pricing/registry-form-consistency.test.ts` (6 tests)
- **Deterministic Cost Engine**: `__tests__/cost-engine/*.test.ts` (49 tests across 6 files, including `caching-regression.test.ts`)
- **UI & End-to-End Optimizer Integration**: `__tests__/components/*.test.tsx` (7 tests across 2 files)
- **Total**: **12 test files, 99 automated tests** (all deterministic, zero mocked financial calculations).
