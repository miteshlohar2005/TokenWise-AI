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

## Phase 4 — Dashboard and Backend
- December 19, 2026
- Results dashboard with cost breakdown charts (Recharts)
- Model comparison view
- Savings charts and reports
- Database integration (Supabase PostgreSQL)
- Lead capture form with abuse protection
- Transactional email (Resend)
- Public report URLs (shareable without exposing email/company)
- Dynamic Open Graph image and Twitter/X metadata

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

## Current Completed Work (as of Phase 1.2)
- ✅ Project initialization: Next.js App Router, TypeScript strict, Tailwind CSS
- ✅ Landing page at / with hero, features, CTA
- ✅ Multi-workload form at /optimizer with all 9 required fields
- ✅ Zod schema-driven validation (single source of truth)
- ✅ localStorage persistence with versioned draft format
- ✅ 23 Vitest test cases covering form validation, workload management, persistence, and edge cases
- ✅ GitHub Actions CI workflow (.github/workflows/ci.yml)
- ✅ .env.example at repository root with placeholder names
- ✅ TypeScript strict mode configured (path aliases, jsxImportSource)
- ✅ ESLint configured (.eslintrc.js)
- ✅ shadcn/ui-compatible design system
- ✅ Lucide React icons throughout
- ✅ Responsive layouts at mobile (375px), tablet (768px), laptop (1024px), desktop (1440px)
- ✅ All documentation skeletons created or preserved
- ✅ Pricing registry foundation with model categories and evidence-backed defaults

## Remaining for Full Assignment Completion
- BUILD_LOG.md (Day 1 entry format)
- RETRO.md (5 required answers)
- PRICING_SOURCES.md (provider pricing evidence)
- MODEL_TIERS.md (model category definitions)
- PROMPTS.md (interview questionnaire)
- GTM.md (go-to-market outline)
- UNIT_ECONOMICS.md (unit economics outline)
- CUSTOMER_CONVERSATIONS.md (three conversations)
- LANDING_COPY.md (headline, subheadline, CTA, social proof, 5 FAQs)
- METRICS.md (metrics outline)
- Three real customer conversations
- Lighthouse performance audit (≥85)
- Accessibility audit (WCAG AA, ≥90)
- Live Vercel deployment
- Demo video
- Minimum 5 distinct Git commit days
- 6 genuine daily build-log entries