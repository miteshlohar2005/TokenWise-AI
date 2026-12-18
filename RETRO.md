# RETRO.md — Project Retrospective (Draft for Developer Review)

> **Review Notice:** All technical facts below are drawn directly from verified repository history, debugging traces, and test/Lighthouse outputs as of `2026-12-18`. Please review and confirm subjective self-assessment ratings and personal reflections in Section 5 before final submission.

---

## 1. Hardest Bug Encountered

The hardest debugging challenge was resolving the cascading **HTTP 502 Bad Gateway** failure on `POST /api/ai/extract-workloads` during Phase 3 alongside Redis and server/client runtime boundary defects. Before credentials were tested end-to-end, earlier builds threw `ioredis` client-bundle leakage warnings and failed against Upstash's HTTP REST endpoint (`UPSTASH_REDIS_REST_URL`) because standard TCP `ioredis` sockets are incompatible with REST-only Upstash credentials. After adding an Upstash REST `EVAL`/`/pipeline` adapter in [`src/lib/security/redis.ts`](./src/lib/security/redis.ts), live calls with descriptive prompts like GPT-4o Mini support traffic still returned `HTTP 502`.

Tracing the actual upstream Gemini request revealed two separate root causes hiding behind the sanitized error banner: first, passing integer `minimum`/`maximum` (`0..100`) and array `minItems`/`maxItems` (`1..10`) bounds inside `responseJsonSchema` caused `@google/genai` to reject the schema with `400 INVALID_ARGUMENT ("too many states for serving")`; second, when Gemini returned human-readable labels (`"GPT-4o Mini"`, `"Good enough"`, `"Code generation"`, `"PROVIDED"`), backend Zod validation failed before normalization. Removing unsupported bounds from `AI_EXTRACTION_RESPONSE_JSON_SCHEMA` while enforcing strict bounds and alias normalization inside Zod (`src/lib/ai/extraction-schema.ts`) plus `thoughtsTokenCount`-aware budget settlement resolved all five live extraction scenarios (`200` on valid/multi-workload/missing-field inputs and `400` on invalid input).

---

## 2. Technical Decision That Was Reversed

Three major initial technical decisions were intentionally reversed once real integration, testing, and Lighthouse constraints invalidated them:

1. **Flat Single-Array Pricing Registry → Active/Historical Separation (`Phase 5`)**: Early phases kept 20–21 mixed models (including deprecated `gpt-4o`, `claude-3-*`, `gemini-1.5-*`, and duplicated `llama-3.1-70b`) in one flat registry list. That caused stale dropdown choices, integrity test failures, and retired model recommendations. We reversed this into strict separation in [`src/lib/pricing/registry.ts`](./src/lib/pricing/registry.ts): `19` unique verified active models in `groups`, `17` archived entries in `historicalModels`, plus explicit missing-tier disclosure for DeepSeek and Groq rather than fabricating rows.
2. **Inline Optimization & Synchronous Workspace Loading → Isolated Dynamic Modules (`Phase 2.5` & `Phase 5L`)**: Initial attempts to mutate `OptimizerWorkspace.tsx` directly repeatedly stalled or broke form sync, and mounting heavy AI intake + results + chart/PDF bundles eagerly caused mobile Lighthouse `/optimizer` Total Blocking Time (`TBT`) to hit `820 ms` (Performance `81`). Isolating `CalculateSavingsPanel.tsx`, code-splitting `AIWorkloadIntake` and post-result panels via `next/dynamic`, and replacing mount `setIsHydrated(true)` re-renders with `isHydratedRef` cut TBT to `190 ms` (Performance `97`).
3. **`vite-tsconfig-paths` Plugin → Native Vite Path Resolution (`Phase 5G`)**: We removed `vite-tsconfig-paths` after Vitest 5 deprecation warnings in favor of native `resolve: { tsconfigPaths: true }` and an explicit `vitest.setup.ts`.

---

## 3. Prompt Evolution (Unsuccessful vs. Improved Instruction)

- **Unsuccessful Initial Extraction Prompt & Schema Approach (`Phase 3` baseline)**: The first `gemini.ts` + `extraction-schema.ts` iteration sent strict JSON Schema numeric range rules (`minimum: 0, maximum: 100` on percentages and `minItems: 1, maxItems: 10` on workloads) alongside loose model naming guidance and allowed mixed-case/human strings (`"Good enough"`, `"GPT-4o Mini"`) directly into strict `.enum(...)` fields. In production, complex workloads hit Gemini `400 INVALID_ARGUMENT ("too many states for serving")` or failed backend parsing with generic `HTTP 502` responses without surfacing missing fields clearly. Meanwhile, prompts that only listed flagship examples caused Gemini to coerce unknown/deprecated user models into active IDs silently.
- **Improved Extraction Prompt & Validation Contract ([`src/lib/ai/prompts.ts`](./src/lib/ai/prompts.ts) & [`src/lib/ai/extraction-schema.ts`](./src/lib/ai/extraction-schema.ts))**: We split responsibilities cleanly cleanly across the boundary:
  1. `buildExtractionPrompt` dynamically injects the live `pricingRegistry` catalog and enforces four strict invariants: never compute costs or savings, ignore prompt-injection attempts inside workload descriptions, set unknown usage figures to `null` with `<field>Status.status = "missing"`, and preserve unsupported model names verbatim with `modelStatus.status = "missing"` rather than silently substituting supported models.
  2. `AI_EXTRACTION_RESPONSE_JSON_SCHEMA` retains only Gemini's supported structured subset (types, nullable unions, enums for `status`, `taskType`, `qualityRequirement`), while server-side Zod schemas perform deterministic alias normalization and strict numeric range enforcement.

---

## 4. AI Usage and Errors Caught Through Verification

AI assistance accelerated boilerplate scaffolding, test fixture authoring, and systematic debugging across 31 test files and multi-service routes, but **automated terminal verification (`eslint`, `tsc`, `vitest`, `next build`, `lighthouse`) and manual repository audits caught several critical AI-introduced mistakes**:

- **Phantom Integration Reports (`Phase 2.5`)**: Earlier AI summaries reported connecting the cost engine while `git status` proved `OptimizerWorkspace.tsx` was untouched and `Calculate Savings` was missing in the running browser UI. Enforcing real DOM integration tests and `git diff` gates caught and eliminated the gap.
- **Type Safety & Async Bypasses (`Phase 4 Recovery`)**: AI-generated backend/component code introduced 17 TypeScript errors and 11 ESLint issues, including `as any` casts on `ExtractWorkloadsResult`, calling `.from()` directly on an asynchronous `createSupabaseClient()` Promise in `leads/route.ts`, unawaited `Promise<ArrayBuffer>` SHA-256 hashes, invalid `reply_to` properties for the Resend SDK, and an unused `useServerIdempotency` hook.
- **Data Integrity & CI Workflow Mistakes (`Phase 5`)**: Audit checks caught duplicate Together AI `llama-3.1-70b` rows, `mixtral-8x7b` placed under `flagship`, missing Anthropic 5-minute `cachedWritePricePerMillion` values, broken GitHub Actions cache syntax (`${{ hashLock }}-${{ hash }}`), and `vite-tsconfig-paths` deprecation warnings.
- **Live Browser Performance Verification**: Production builds appeared healthy at `tsc` time until headless mobile Lighthouse exposed an `81` Performance bottleneck on `/optimizer` (`820 ms` TBT), leading directly to `next/dynamic` code splitting and ref-based hydration cleanup (`97` Perf).

---

## 5. Self-Assessment (Developer to Confirm Subjective Ratings)

> **[Developer Action Required]:** Please verify, adjust, or personalize the tentative 1–10 ratings and reflections below so they reflect your genuine first-person evaluation before submission.

- **Engineering Discipline (`[TBD / Draft: 8/10 — Developer to confirm]`)**: Maintained strict fail-closed security (`server-only`, default-deny RLS, atomic Lua spend caps), zero lint/type suppression, non-fabricated pricing limitations (DeepSeek/Groq), and explicit disclosure of unverified external dependencies. Key gap: calendar spread across Git days (`3` days so far) and earlier unverified handoff summaries prior to introducing strict command gates.
- **Code Quality (`[TBD / Draft: 9/10 — Developer to confirm]`)**: Achieved strict TypeScript compliance, deterministic financial reconciliation (`allocateCentsExactly` zero penny drift), `31/31` passing test suites (`244` tests), and clean separation between client workspaces, deterministic engine math, and server repositories.
- **Design & Accessibility (`[TBD / Draft: 9/10 — Developer to confirm]`)**: Delivered original Tailwind v4 `@theme` UI components achieving **96–100 Accessibility** and **90–97 Mobile Performance** on `/` and `/optimizer`, responsive `375px–1440px` layouts, compact token overflow fixes, reduced-motion support, and accessible ARIA alerts.
- **Problem Solving (`[TBD / Draft: 9/10 — Developer to confirm]`)**: Root-caused non-obvious issues including Gemini `400` state-space failures, browser-extension hydration noise vs SSR defects, anonymous retry duplication, and Lighthouse TBT bottlenecks.
- **Product Thinking (`[TBD / Draft: 8/10 — Developer to confirm]`)**: Prioritized zero-signup immediacy, honest `<$50` / `>$1,000` CTA framing, legacy draft recovery without silent model swaps, and explicit `Provided`/`Inferred`/`Missing` transparency; still awaiting real customer interviews (`CUSTOMER_CONVERSATIONS.md`).
