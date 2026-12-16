# TokenWise AI — LLM Cost Optimizer

## Overview

TokenWise AI is a developer-focused LLM Cost Optimizer web application built with Next.js App Router, TypeScript, Tailwind CSS v4, Zod, and a deterministic financial optimization engine. Users can configure AI workloads manually or describe them in natural language (`Describe with AI`), review extracted parameters with explicit `Provided`, `Inferred`, and `Missing` indicators, and compute deterministic cost savings across 20 verified models from 7 providers.

## Architecture & Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 16.5 (App Router + Turbopack) |
| Language | TypeScript (`strict: true`) |
| Styling | Tailwind CSS v4 (`@theme` tokens in `src/styles/globals.css`) |
| UI & Icons | Custom accessible UI primitives + Lucide React |
| Forms & Validation | React Hook Form + Zod (`src/forms/cost-form.schema.ts` synced with `pricingRegistry`) |
| AI Intake (Optional) | `@google/genai` server-side structured extraction (`POST /api/ai/extract-workloads`) |
| Rate Limit & Spend Cap | Upstash Redis REST / `ioredis` adapter with atomic Lua `EVAL` enforcement |
| Testing | Vitest + `jsdom` (15 test files, 117 tests) |
| Client Persistence | `localStorage` (`tokenwise-ai:workload-draft:v1`) |

## Quick Start

### Prerequisites
- Node.js >= 18.17
- npm

### Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Optional for "Describe with AI": add GEMINI_API_KEY, GEMINI_MODEL,
#    UPSTASH_REDIS_REST_URL, and UPSTASH_REDIS_REST_TOKEN to .env.local.
#    Manual entry and cost optimization run without API keys.

# 4. Run development server
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (`localhost:3000`) |
| `npm run build` | Produce Next.js production build |
| `npm run lint` | Run ESLint (`--max-warnings 0`) |
| `npm run typecheck` | Run TypeScript strict type check (`tsc --noEmit`) |
| `npm test` | Run full Vitest test suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Implemented Capabilities (Phases 1–3)

1. **Landing Page (`/`)**: Responsive navbar, two-column hero, illustrative dashboard preview, 7 supported AI providers, feature grid, workflow explanation, privacy guarantees, accessible FAQ accordions, and footer.
2. **Optimizer Workspace (`/optimizer`)**:
   - **Manual Entry**: Nine-field validated workload editor grouped by Model Configuration, Usage Metrics, Workload Requirements, and Optimization Opportunities, synchronized dynamically with `pricingRegistry`.
   - **Describe with AI (`AIWorkloadIntake`)**: Natural-language input (`1–4,000` chars) backed by `/api/ai/extract-workloads`, editable workload review with `Provided` / `Inferred` / `Missing` field indicators, explicit unsupported-model warnings without silent substitution, and confirm-to-portfolio integration.
   - **Portfolio Management**: Add, duplicate, remove, and confirmed reset actions with `localStorage` draft persistence.
3. **Deterministic Cost Engine & Results Dashboard**:
   - Full-precision intermediate math across quality-constrained model substitution, verified prompt caching (`>= 1,024` repeated prefix tokens, cache-write checks), verified batch pricing checks, and separate 20% Meterline committed discount.
   - Largest-remainder integer-cent reconciliation (`allocateCentsExactly`) ensuring displayed incremental breakdown rows equal total monthly savings with zero penny discrepancy.
   - Results dashboard displaying cost summary, savings chart, incremental breakdown, per-workload recommendations, up to 3 alternative models, pricing sources, assumptions, skipped reasons, and conditional business CTA.

## Security Model

- **Server-only credentials**: `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` never enter client bundles or `localStorage`.
- **Atomic `$5` Daily Budget Cap (`src/lib/security/ai-budget.ts`)**: Lua `EVAL` reserves conservative per-request ceilings across concurrent requests and every retry attempt (`budget:{YYYY-MM-DD}` + `budget:reservation:{YYYY-MM-DD}`), accounts for `thoughtsTokenCount`, settles idempotently against the reservation's UTC day across midnight rollovers, and never releases reservations when upstream billing is uncertain (e.g., timeouts or 5xx failures).
- **Atomic Spoof-Resistant Rate Limiting (`src/lib/security/rate-limit.ts`, `client-ip.ts`)**: Single-round-trip Lua `EVAL` window enforcement with SHA-256 bucket hashing that ignores client-spoofable forwarded headers unless `VERCEL=1` or `TRUST_PROXY_HEADERS=true`.
- **Fail-Closed & Sanitized Errors**: Redis outages fail closed (`HTTP 503`) with manual-entry fallback; server logs and HTTP error responses never expose API keys, Redis tokens, or raw user descriptions.

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [PRICING_SOURCES.md](./PRICING_SOURCES.md)
- [PROMPTS.md](./PROMPTS.md)
- [TESTS.md](./TESTS.md)
- [BUILD_LOG.md](./BUILD_LOG.md)

## License

MIT License — Author: **Mitesh Lohar** ([@miteshlohar2005](https://github.com/miteshlohar2005))
