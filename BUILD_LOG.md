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
