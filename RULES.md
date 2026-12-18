# RULES.md — Development Rules & Mandatory Policies

> **Governance Update (2026-12-18):** Original Phase 0/1 baseline rules below remain active (no committed secrets, strict TypeScript, Zod single source of truth, deterministic financial calculations, no fabricated interviews/logs/metrics). Where early Phase 0 lines refer to *"Phase 1"* or deferred integrations, live **Phases 3–5** capabilities (`@google/genai` intake, Upstash Redis Lua security, Supabase `server-only` repositories, Resend emails, PDF/OG routes, native Vitest `tsconfigPaths`, and ESLint `--max-warnings 0` without standalone Prettier) now govern active development.

## 1. Git & Repository

### 1.1 Preserve Existing Repository
- The Git repository at `C:\Users\lohar\Desktop\TokenWise AI` must be preserved
- Remote: `https://github.com/miteshlohar2005/TokenWise-AI.git`
- All work happens on the `main` branch unless otherwise specified
- Never force-push or rewrite public history

### 1.2 Commit Message Format
- Conventional Commits format: `type(scope): description`
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
- Append attribution: `Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>`

### 1.3 Never Commit Secrets
- `.env`, `.env.*`, credential files never committed
- `.gitignore` enforces this (already configured)
- Check `git status` before every commit

## 2. AI Usage Policy

### 2.1 AI Only for Workload Extraction (Later Phases)
- Phase 1: Zero AI-generated content in UI, pricing, or calculations
- Phase 2+: AI may assist with cost optimization recommendations
- Never AI-generate benchmarks, customer interviews, or test results

### 2.2 Deterministic Calculations
- All cost calculations must be deterministic
- No random factors or external API dependencies in Phase 1
- Easy to plug in real integrations later

### 2.3 No Fabrication
- Do not backdate commits
- Do not fabricate build-log entries
- Do not invent pricing, benchmarks, or customer data

## 3. Code Quality

### 3.1 TypeScript Strict Mode
- `tsconfig.json` must have `strict: true`
- No `any` types where alternatives exist
- All public functions/methods have explicit return types
- Enforce at build time: `npm run typecheck`

### 3.2 Component Standards
- All components in `src/components/`
- shadcn/ui components preferred
- Lucide React icons for all visual icons
- Accessible by default (ARIA labels, keyboard focus)

### 3.3 Validation
- Zod schemas drive all form validation
- Schema defined in single location (`src/forms/cost-form.schema.ts`)
- Types inferred from Zod, never duplicated

### 3.4 Testing
- Vitest as test runner
- Minimum 80% coverage for business logic
- Form validation tests + cost calculation tests
- Run: `npm test` or `npx vitest`

### 3.5 Linting & Formatting
- ESLint + Prettier configured
- Run: `npm run lint` or `npx eslint .`
- Prettier on save recommended
- No unresolved variables or directives

## 4. Security

### 4.1 API Key & Secret Policy
- **Never** expose API keys or secrets in client code
- All environment variables go through `.env.example` only
- `.env` files in `.gitignore`
- Server-side only access via Next.js `process.env`

### 4.2 Data Classification
| Data | Storage | Handling |
|------|---------|----------|
| Form inputs | localStorage | Non-sensitive, persists client-side |
| Cost results | Server-rendered | View-only, no edit |
| API keys | Never stored | N/A |
| User passwords | Never | N/A |

### 4.3 Environment Variable Strategy
- `.env.example` documents required vars (no values)
- Actual values never committed
- Access via `process.env.VAR_NAME` on server side
- Client components use proxy via Next.js `next/env`

## 5. Design & UI

### 5.1 Design System
- Tailwind CSS color palette brand-neutral (swap for own brand)
- shadcn/ui component primitives
- Lucide React for all icons
- WCAG AA color contrast minimum
- Mobile-first responsive design

### 5.2 Accessibility
- All interactive elements keyboard navigable
- Semantic HTML (button vs. div, h1-h6 hierarchy)
- Alt text on all meaningful icons/images
- Focus-visible states on all focusable elements

### 5.3 No Prebuilt Dashboard Templates
- Original UI design required
- No copying from shadcn/ui examples verbatim
- Custom layouts and interactions

## 6. Project Maintenance

### 6.1 Daily Development Progress
- Make genuine daily progress (commit, even if small)
- One meaningful change per day minimum
- Track progress in PHASES.md

### 6.2 No Backdating
- Commits reflect actual development time
- Never fabricate dates or timestamps

### 6.3 Documentation Skeletons
- All documentation files exist from Phase 0
- PRD.md, ARCHITECTURE.md, RULES.md, PHASES.md, DESIGN.md, FOLDER_STRUCTURE.md, README.md
- Keep updated as project evolves

### 6.4 CI/CD Foundation
- GitHub Actions CI workflow `.github/workflows/ci.yml`
- Must pass: lint, type-check, tests
- Auto-run on every push to main
- Do not auto-deploy without review

### 6.5 Environment Variable Configuration
- `npm run dev` requires `.env.example` or `.env`
- Verify `npm run typecheck` passes
- Verify `npm run build` produces production build

### 6.6 Cost Calculations Deterministic
- All cost calculations based on submitted form data
- No external API calls in Phase 1
- Easy to extend later with Gemini API, etc.

## 7. Mandatory MVP Requirements Status (Updated 2026-12-18)

| # | Requirement | Status |
|---|---|---|
| 1 | Landing page with hero, features, CTA | ✅ Implemented & Lighthouse-verified |
| 2 | Multi-workload manual & AI input form | ✅ Implemented & tested |
| 3 | Every field required by assignment | ✅ All 9 validated fields implemented |
| 4 | Form validation and `localStorage` persistence | ✅ Implemented & tested |
| 5 | Verified model pricing registry | ✅ 19 active verified + 17 historical models |
| 6 | Automated tests | ✅ 244 passing tests across 31 suites |
| 7 | GitHub Actions CI for lint, typecheck, tests, build | ✅ Fixed workflow (`.github/workflows/ci.yml`) |
| 8 | Environment variable isolation & security | ✅ `.env.local` ignored/untracked; `server-only` enforced |
| 9 | Required submission documentation | ✅ All 14+ root docs created (`BUILD_LOG.md` hours, `CUSTOMER_CONVERSATIONS.md`, `RETRO.md` ratings pending user) |

*Historical Phase 0 plan evolved into full Phases 1–5 delivery above.*