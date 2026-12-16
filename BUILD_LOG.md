# Build Log â€” TokenWise AI Phase 1

## Summary
This document captures the critical bug-fixing work completed during Phase 1.3 and Phase 1.4 of the TokenWise AI project. All verification commands now pass with exit code 0.

## Phase 1.3 Critical Bug Fixes

### ESLint
- **Issue**: `'eslint' is not recognized as an internal or external command`
- **Root cause**: ESLint not installed as devDependency
- **Fix**: Installed `eslint`, `@eslint/js`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`, `eslint-plugin-react`, `eslint-plugin-react-hooks`; created `eslint.config.cjs` with flat config format; removed legacy `.eslintrc.js`

### TypeScript JSX Runtime
- **Issue**: TS2875: JSX tag requires `@mui/material/jsx-runtime`
- **Root cause**: `jsxImportSource: "@mui/material"` in `tsconfig.json` incorrectly configured
- **Fix**: Removed `jsxImportSource` from `tsconfig.json`, restoring standard Next.js React JSX configuration

### Package Type Conflict
- **Issue**: `Specified module format (CommonJs) is not matching the module format of the source code (EcmaScript Modules)`
- **Root cause**: `"type": "commonjs"` in `package.json` conflicted with ESM source files
- **Fix**: Removed `type` field from `package.json` (defaults to commonjs but Next.js handles module resolution); renamed config files for compatibility

### JSX Runtime & Server Components
- **Issue**: `useState` imported into React Server Component; `useForm` not in react-server export
- **Fix**: Added `"use client"` directive at top of `src/app/costs/form/page.tsx`; properly separated Server/Client component boundaries

### CSS Import Path
- **Issue**: `Module not found: Can't resolve './styles/globals.css'`
- **Root cause**: Incorrect relative import path from `src/app/layout.tsx`
- **Fix**: Changed `import "./styles/globals.css"` to `import "../styles/globals.css"`

### Test Suite
- **Issue**: Two test directories with same test file; incorrect import paths
- **Fix**: Consolidated into single `__tests__/forms/cost-form.test.ts` with correct `../../src/forms/cost-form.schema` import

### Production Build & Routes
- **Issue**: Turbopack build errors; missing `/optimizer` route
- **Fix**: Fixed PostCSS config; added `src/app/optimizer/page.tsx`; verified `/`, `/optimizer`, `/costs/form` all return HTTP 200

### Verification Results (Phase 1.3)
- `npm run lint` â†’ exit code 0 âœ“
- `npm run typecheck` â†’ exit code 0 âœ“
- `npm test` â†’ 23 tests passing âœ“
- `npm run build` â†’ successful production build âœ“
- All production routes verified (HTTP 200) âœ“

## Phase 1.4 Targeted Fixes

### ESLint Coverage Errors
- **Issue**: `coverage/block-navigation.js` and `coverage/theme.js` had unused eslint-disable directives
- **Fix**: Added `coverage`, `out`, `dist`, `next-env.d.ts` to eslint ignore patterns in `eslint.config.cjs`; `coverage/` already in `.gitignore`

### Tailwind CSS v4
- **Issue**: `@tailwind base`, `@tailwind components`, `@tailwind utilities` unknown at rules (Tailwind v4 uses `@import "tailwindcss"`)
- **Fix**: Replaced `@tailwind` directives with `@import "tailwindcss"` in `src/styles/globals.css`; Tailwind v4.3.5 already installed

### Turbopack Root Warning
- **Issue**: Next.js ignored `package-lock.json` outside current Git repository
- **Fix**: Created `next.config.js` with `turbopack: { root: process.cwd() }`; build succeeds

### Strengthened Workload Validation
- **Issue**: Schema needed stronger validation for empty/whitespace models, unsafe integers, provider/model cross-validation
- **Fix**: Added `.nonempty()`, `.trim()` to model field; added `Number.MAX_SAFE_INTEGER` bounds on numeric fields; exported `providerModels` and `defaultModels` registries; updated tests to assert rejection of empty strings, whitespace-only strings, INFINITY, -INFINITY, NaN, and MAX_SAFE_INTEGER+1

### Optimizer Routing
- **Issue**: `/optimizer` rendered intermediate CTA; `/costs/form` had actual editor; landing page CTA pointed to `/optimizer` unnecessarily
- **Fix**: Created `/optimizer` as canonical workload editor route; landing page CTA now directly navigates to `/costs/form`; `/costs/form` preserved through redirect

### Documentation Status
- **Missing**: `BUILD_LOG.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md` need creation
- **Present**: `AGENTS.md`, `ARCHITECTURE.md`, `DESIGN.md`, `FOLDER_STRUCTURE.md`, `PHASES.md`, `PRD.md`, `README.md`, `RULES.md`, `TESTS.md`
- **To create**: `BUILD_LOG.md` (in progress), `PRICING_SOURCES.md`, `MODEL_TIERS.md`, and other documentation outlines

## Phase 1.4 Verification Results

All commands pass with exit code 0:
- `npm run lint` â†’ exit code 0 âœ“
- `npm run typecheck` â†’ exit code 0 âœ“
- `npm test` â†’ 25 tests passing (100% coverage on schema file) âœ“
- `npm run build` â†’ successful production build âœ“

Production routes verified:
- `/` â†’ HTTP 200 âœ“
- `/optimizer` â†’ HTTP 200 âœ“
- `/costs/form` â†’ HTTP 200 âœ“

Remaining genuine blockers: Documentation files (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, etc.) need creation outlines.

## Phase 1.5 UI Redesign & Optimizer Workspace Implementation

### Tailwind CSS v4 Design Tokens & Global Styling
- Registered custom design tokens (`--color-primary`, `--color-primary-hover`, `--color-primary-light`, `--color-savings`, `--color-savings-bg`, `--color-background`, `--color-surface`, `--color-foreground`, `--color-muted`, `--color-border`, `--color-error`, `--font-sans`, `--font-mono`, shadows) in `src/styles/globals.css` using Tailwind CSS v4 `@theme`
- Updated `src/app/layout.tsx` with clean base shell classes and focus-visible styling

### Reusable Components
- `src/components/ui/Button.tsx` â€” `Button` and `ButtonLink` primitives with accessible variants (`primary`, `secondary`, `outline`, `ghost`, `danger`) and sizes (`sm`, `md`, `lg`)
- `src/components/ui/SectionHeading.tsx` â€” Consistent section eyebrow, title, and description header
- `src/components/ui/FormField.tsx` â€” Accessible `<label htmlFor>`, helper text, and `role="alert"` error rendering
- `src/components/layout/Navbar.tsx` â€” Responsive sticky navigation with TokenWise AI wordmark, section links, mobile menu drawer with Escape support, and primary CTA
- `src/components/layout/Footer.tsx` â€” Multi-column B2B SaaS footer with product links, privacy badge, GitHub link, and copyright
- `src/components/landing/HeroPreview.tsx` â€” Dashboard preview card with clearly labeled illustrative Phase 2 preview data
- `src/components/landing/ProviderList.tsx` â€” Provider cards backed by `providerModels` in `src/forms/cost-form.schema.ts`
- `src/components/landing/FeatureCard.tsx` â€” Feature cards explicitly distinguishing `Available Now Â· Phase 1` from `Coming Â· Phase 2 / Phase 4`
- `src/components/landing/FAQAccordion.tsx` â€” Keyboard-accessible disclosure accordions
- `src/components/optimizer/WorkloadCard.tsx` â€” Responsive workload summary card with Duplicate and Remove actions

### Landing Page (`src/app/page.tsx`)
- Implemented all 11 sections: responsive `Navbar`, two-column hero with primary CTA to `/optimizer`, `HeroPreview`, `ProviderList` (7 providers), 6 `FeatureCard`s, 3-step How It Works, Privacy & Transparency section, 5 FAQ accordions, Final CTA, and `Footer`

### Optimizer Workspace & Persistence
- Implemented `src/lib/storage.ts` (`tokenwise-ai:workload-draft:v1`) with schema version checks, Zod validation on restore, graceful corrupted-JSON/outdated-version fallbacks, and unavailable-storage detection
- Implemented `src/components/optimizer/OptimizerWorkspace.tsx` and updated `src/app/optimizer/page.tsx` as the canonical `/optimizer` workspace with 4 grouped fieldsets (Model Configuration, Usage Metrics, Workload Requirements, Optimization Opportunities), dynamic provider-to-model filtering, React Hook Form + `zodResolver(costFormSchemaWithValidation)`, live workload count, live `localStorage` draft persistence indicator, add/duplicate/remove actions, reset confirmation dialog, and empty/error states without any fake Phase 2 cost math
- Updated `src/app/costs/form/page.tsx` to redirect to `/optimizer`

### Lint & Test Updates
- Updated `eslint.config.cjs` to use `@typescript-eslint/no-unused-vars` instead of core `no-unused-vars` so TypeScript callback parameter types are checked cleanly
- Preserved all 25 existing tests in `__tests__/forms/cost-form.test.ts` and added 7 unit tests in `__tests__/lib/storage.test.ts` (32 tests total)

### Browser Verification Status
- Restarted development server on port 3000 (`Ready in 737ms`, `GET / 200`)
- Invoked the Chrome DevTools browser verification subagent; connection failed with `Could not find DevToolsActivePort for chrome at C:\Users\lohar\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` because Chrome remote debugging (`chrome://inspect/#remote-debugging`) is not enabled on the host
- Live visual verification at `375px`, `768px`, `1024px`, and `1440px` and screenshot capture require candidate confirmation in a local browser

### Phase 1.5 Verification Results
- `npm run lint` â†’ exit code 0 âœ“
- `npm run typecheck` â†’ exit code 0 âœ“
- `npm test` â†’ exit code 0 (2 test files, 32 tests passing) âœ“
- `npm run build` â†’ exit code 0 (Next.js 16.5.2 Turbopack production build; `/`, `/optimizer`, `/costs/form` prerendered) âœ“
- `npm run lint` (final pass) â†’ exit code 0 âœ“

## Phase 1.5 Customer-Facing Polish & Dev Indicator Fixes

### Customer-Facing Terminology Cleanup
- Replaced internal engineering/phase wording across customer-facing UI in `Navbar.tsx`, `Footer.tsx`, `HeroPreview.tsx`, `page.tsx`, `OptimizerWorkspace.tsx`, and `storage.ts`:
  - `"Phase 1 Live"` â†’ `"No login required"`
  - `"Phase 1.5 Financial Analysis Workspace"` â†’ `"AI Cost Intelligence"`
  - `"Saved to localStorage"` â†’ `"Draft saved"` (along with `"Draft restored"` and `"Draft cleared"`)
  - `"Phase 1 Summary"` â†’ `"Usage overview"`
  - `"Phase 2 Cost Engine Upcoming"` â†’ `"Cost analysis coming soon"`
  - Removed `Phase 1`, `Phase 1.5`, `Phase 2`, `Phase 4`, `Zod`, and `localStorage` references from customer-facing copy while keeping unavailable features clearly marked as `"Coming soon"` / `"Illustrative preview"`

### Root-Cause Fixes (Next.js Dev Indicator & UI Sync)
- **Next.js `missing-data-scroll-behavior` warning**: `src/styles/globals.css` set `scroll-behavior: smooth` on `html` without `data-scroll-behavior="smooth"` on `<html>`, causing Next.js 16 (`disable-smooth-scroll.js`) to emit a `warnOnce` dev-overlay issue on route transitions; added `data-scroll-behavior="smooth"` to `<html>` in `src/app/layout.tsx`
- **Persistence & reset cycle in `OptimizerWorkspace.tsx`**: Replaced object-reference `useWatch` + `useEffect` saving with `watch(...)` subscription and `skipNextSaveRef` so initial draft restoration does not overwrite `"Draft restored"` and confirmed reset (`clearWorkspaceState`) does not immediately re-persist defaults
- **Dependent model select sync**: Switched `#model` to React Hook Form `<Controller>` so changing `#provider` updates the `<select>` DOM value to the provider's default model synchronously with the new `<option>` list

### Interactive UI Tests Added
- Added `__tests__/components/optimizer-workspace.test.tsx` (3 DOM tests verifying clean customer copy with zero `console.error`/`console.warn`, provider-to-model sync + inline validation, and add/duplicate/reload-restore/remove/confirmed-reset persistence)

### Polish Verification Results
- `npm run lint` â†’ exit code 0 âœ“
- `npm run typecheck` â†’ exit code 0 âœ“
- `npm test` â†’ exit code 0 (3 test files, 35 tests passing) âœ“
- `npm run build` â†’ exit code 0 âœ“
- `npm run lint` (post-test pass) â†’ exit code 0 âœ“
- Browser DevTools check remained blocked (`DevToolsActivePort` missing / `chrome://inspect/#remote-debugging` not enabled on host); visual browser confirmation of the Next.js dev overlay and responsive viewports requires candidate confirmation

## Phase 2.5 Frontend Integration & Production Cost Engine Connection

### Pricing Registry & Production Cost Engine
- Fixed `pricingRegistry.getModel(modelId)` in `src/lib/pricing/registry.ts` (previously returned early on the first provider group, breaking non-OpenAI model lookups)
- Implemented deterministic optimization engine in `src/lib/cost-engine/optimizer.ts` (exported via `src/lib/cost-engine/index.ts`):
  - `calculatePromptCachingCost` enforcing `>= 1,024` prefix tokens/request threshold, verified `cache-read-available` support, cache-write overhead when `cachedWritePricePerMillion` is set, rejection of unknown required cache-write pricing, configurable cache-hit assumptions (default 50%), and fractional monetary precision
  - `calculateBatchCost` requiring verified batch input/output pricing without fake 50% fallbacks
  - `findAlternativeModels` returning up to 3 suitable lower-cost models respecting `taskType`, `contextWindow`, and `qualityRequirement`
  - `optimizeWorkload` and `optimizePortfolio` aggregating unrounded raw costs before cent rounding, preventing double-counting across model substitution, batch, and caching, and separating `optimizedMonthlyCostBeforeMeterline` from `meterlineDiscountAmount` (20%)

### Results Dashboard & Optimizer Integration
- Fixed TypeScript and React DOM issues across `src/components/results/*` (`ResultsDashboard.tsx`, `CostSummary.tsx`, `SavingsBreakdown.tsx`, `SavingsChart.tsx`, `WorkloadResults.tsx`, `ModelRecommendations.tsx`, `AssumptionsPanel.tsx`, `BusinessCTA.tsx`)
- Created `src/components/optimizer/CalculateSavingsPanel.tsx` encapsulating validated workload input, full-width primary **Calculate Savings** button, production engine execution, stale result invalidation on workload mutations, error handling, and smooth scroll to `ResultsDashboard`
- Connected `CalculateSavingsPanel` into `src/components/optimizer/OptimizerWorkspace.tsx` directly below Configured Workloads and removed the obsolete `Cost analysis coming soon` placeholder
- Added `formatCompactTokenCount` in `src/lib/utils.ts` and updated `WorkloadCard.tsx` and `OptimizerWorkspace.tsx` to format large counts (`1K`, `1M`, `2.5B`) without card overflow while preserving exact values in `title` / `aria-label`

### Regression & UI Integration Tests
- Created `__tests__/cost-engine/caching-regression.test.ts` (9 tests covering cache-write overhead, unknown required cache-write pricing, minimum 1,024-token prefix threshold, unsupported caching, cache-hit assumptions, fractional precision, unsupported batch pricing, and savings reconciliation)
- Created `__tests__/components/optimizer-integration.test.tsx` (3 DOM integration tests verifying Calculate Savings activation, production engine execution, multi-workload aggregation, stale invalidation, reset clearing, compact `2.5B` token rendering, and BusinessCTA thresholds)
- Updated `__tests__/components/optimizer-workspace.test.tsx` to assert `Calculate Savings` instead of the removed placeholder

### Browser Verification Status (Port 3001)
- Started `npm run dev -- --port 3001` (`Ready in 1037ms`) and invoked the Chrome DevTools browser verification subagent
- Connection failed (`DevToolsActivePort` missing / `chrome://inspect/#remote-debugging` not enabled on host); live browser interaction and screenshots remain unverified via automated tooling and require manual confirmation

## Phase 2 Pricing Registry Consistency Check

### Schema & Registry Synchronization
- Updated `src/forms/cost-form.schema.ts` to derive `providerModels` directly from `pricingRegistry.groups` and added `isModelSupportedForProvider(provider, model)` validation in `costFormSchemaWithValidation`
- Removed unsupported/unverified identifiers from selectable form options (`gemini-1.0-pro`, `mistral-small-2311`, and cross-provider `gemini-1.5-pro` under `together`)
- Updated `src/lib/storage.ts`, `src/components/optimizer/WorkloadCard.tsx`, `src/components/optimizer/OptimizerWorkspace.tsx`, and `src/components/optimizer/CalculateSavingsPanel.tsx` so saved drafts or workloads containing unsupported models are preserved without silent substitution, display clear `role="alert"` validation errors, and let users select a supported model inline

### Official Source Audit & Documentation
- Audited provider pricing documentation on `2026-12-16` and updated `PRICING_SOURCES.md` with actual verification findings, explicit disclosure of unavailable primary per-snapshot evidence for legacy 2024 models, and rate changes observed vs. the `2026-06-15` canonical test registry snapshot
- Added `__tests__/pricing/registry-form-consistency.test.ts` (6 tests) and an unsupported saved-workload recovery test in `__tests__/components/optimizer-integration.test.tsx` (99 tests total across 12 test files)
- Updated `TESTS.md`, `ARCHITECTURE.md`, and `BUILD_LOG.md`

## Phase 3 AI Workload Intake, HTTP 502 Fix, Security Hardening & Financial Consistency

### AI Workload Intake & Live Gemini Structured Output
- Implemented `src/lib/ai/` (`prompts.ts`, `extraction-schema.ts`, `gemini.ts`, `extract-workloads.ts`, `types.ts`), `src/app/api/ai/extract-workloads/route.ts`, and `src/components/optimizer/AIWorkloadIntake.tsx` integrated inside `src/components/optimizer/OptimizerWorkspace.tsx` (`Manual Entry` / `Describe with AI` tabs)
- Configured `src/lib/security/redis.ts` with an Upstash REST adapter (`EVAL` + `/pipeline`) alongside `ioredis` support so server routes operate cleanly with Upstash REST credentials
- Diagnosed and resolved the live `HTTP 502` extraction failure caused by:
  - Aliased/mixed-case model and enum labels (e.g., `"GPT-4o Mini"`, `"Good enough"`, `"Code generation"`, `"PROVIDED"`) -> normalized via `aiExtractionResponseSchema` while preserving unsupported model identifiers (`gemini-1.0-pro`) for explicit user review
  - Gemini `400 INVALID_ARGUMENT` (`"too many states for serving"`) triggered by integer `minimum`/`maximum` (`0..100`) and array `minItems`/`maxItems` (`1..10`) constraints in `responseJsonSchema` -> simplified `AI_EXTRACTION_RESPONSE_JSON_SCHEMA` to Gemini's supported subset while retaining strict Zod validation server-side
  - Explicit handling and sanitized `stderr` diagnostic logging for `finishReason` (`MAX_TOKENS`, `SAFETY`, `RECITATION`, `BLOCKLIST`, `PROHIBITED_CONTENT`), `statusCode === 400`, and `thoughtsTokenCount` token accounting
- Verified all 5 live extraction scenarios (`HTTP 200` for GPT-4o Mini 9 fields, GPT-4o missing fields, multi-workload extraction, unsupported `gemini-1.0-pro` preservation; `HTTP 400` for empty input) against `http://localhost:3001/api/ai/extract-workloads`

### Security Hardening Audit
- **Atomic Budget & Retry Accounting (`src/lib/security/ai-budget.ts`, `src/lib/ai/extract-workloads.ts`)**:
  - Updated `extractWorkloadsAPI` to reserve budget independently before every Gemini attempt including retries, rather than sharing one reservation across retries
  - Preserved reservations whenever upstream billing is uncertain (`timeout` or 5xx/network failure without usage metadata) instead of releasing reservations to `$0`, while settling actual usage (including `thoughtsTokenCount`) when `usageMetadata` is returned
  - Embedded UTC dates (`res:{YYYY-MM-DD}:...`) in reservation IDs so requests crossing `00:00:00 UTC` reconcile idempotently against the reserved day
- **Atomic Spoof-Resistant Rate Limiting & Fail-Closed Behavior (`src/lib/security/rate-limit.ts`, `src/lib/security/client-ip.ts`, `src/app/api/ai/extract-workloads/route.ts`)**:
  - Replaced pipeline rate-limiting and fail-open fallbacks with single atomic Lua `EVAL` (`INCR` + `PEXPIRE` on first hit + `PTTL`) failing closed (`HTTP 503` when Redis is unavailable or failing)
  - Hardened `getClientIP()` with SHA-256 salted hashing and ignored spoofable proxy headers (`X-Forwarded-For`, `CF-Connecting-IP`, `X-Real-IP`) unless running on Vercel (`VERCEL=1`) or with `TRUST_PROXY_HEADERS=true`

### Financial Consistency & Rounding Reconciliation
- Eliminated the one-cent discrepancy between displayed incremental breakdown rows and total displayed monthly savings in `src/lib/cost-engine/optimizer.ts` via deterministic largest-remainder integer-cent allocation (`allocateCentsExactly`) while preserving full floating-point intermediate math
- Documented unresolved pricing audit items in `PRICING_SOURCES.md`
- Updated `README.md`, `ARCHITECTURE.md`, `PROMPTS.md`, `TESTS.md`, `PRICING_SOURCES.md`, `.env.example`, and removed temporary `.cjs` diagnostic scratch scripts

### Phase 3 Final Verification Summary
- Added `__tests__/ai/extraction-schema-and-gemini.test.ts` (7 tests) and `__tests__/security/ai-budget-and-rate-limit.test.ts` (7 tests), plus rounding reconciliation and AI reload persistence regression tests (**15 test files, 117 passing tests**)
