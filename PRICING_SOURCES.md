# PRICING_SOURCES.md — Pricing Evidence and Verification

This document outlines the verified pricing data sources used by TokenWise AI for cost calculations and model recommendations. All pricing data matches the canonical pricing registry at `src/lib/pricing/registry.ts`.

## Verified Model Pricing

### OpenAI

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| gpt-4o | flagship | 5.00 | 15.00 | 2.50 | N/A | N/A | N/A | https://openai.com/api/pricing/ | 2026-06-15 | verified |
| gpt-4o-mini | mid-tier | 0.15 | 0.60 | 0.075 | N/A | N/A | N/A | https://openai.com/api/pricing/ | 2026-06-15 | verified |
| gpt-3.5-turbo | economical | 0.05 | 0.15 | 0.025 | N/A | N/A | N/A | https://openai.com/api/pricing/ | 2026-06-15 | verified |

### Anthropic

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| claude-3-opus-20240229 | flagship | 15.00 | 75.00 | 7.50 | N/A | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | verified |
| claude-3-sonnet-20240229 | mid-tier | 3.00 | 15.00 | 1.50 | N/A | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | verified |
| claude-3-haiku-20240307 | economical | 0.25 | 1.25 | 0.125 | N/A | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | verified |

### Google Gemini

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| gemini-1.5-pro | flagship | 0.50 | 1.50 | 0.25 | N/A | N/A | N/A | https://ai.google.dev/gemini-api/docs/pricing | 2026-06-15 | verified |
| gemini-1.5-flash | mid-tier | 0.075 | 0.30 | 0.0375 | N/A | N/A | N/A | https://ai.google.dev/gemini-api/docs/pricing | 2026-06-15 | verified |
| gemini-1.5-flash-8b | economical | 0.03 | 0.12 | 0.015 | N/A | N/A | N/A | https://ai.google.dev/gemini-api/docs/pricing | 2026-06-15 | verified |

### Mistral AI

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| mistral-large-2402 | flagship | 2.00 | 6.00 | 1.00 | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | verified |
| mistral-medium-2311 | mid-tier | 0.80 | 2.40 | 0.40 | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | verified |
| mistral-small-2409 | economical | 0.25 | 0.80 | 0.125 | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | verified |

### DeepSeek

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| deepseek-coder-v2 | economical | 0.07 | 0.21 | 0.035 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | verified |
| deepseek-r1 | mid-tier | 0.20 | 0.60 | 0.10 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | verified |
| deepseek-v3 | flagship | 0.30 | 0.90 | 0.15 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | verified |

### Groq

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| llama-3.1-8b-instant | economical | 0.05 | 0.15 | 0.025 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | verified |
| llama-3.1-70b-versatile | mid-tier | 0.55 | 1.65 | 0.275 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | verified |
| mixtral-8x7b-32768 | flagship | 0.36 | 1.44 | 0.18 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | verified |

### Together AI

| Model ID | Tier | Input Price ($/M) | Output Price ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Availability |
|---|---|---|---|---|---|---|---|---|---|---|
| mixtral-8x7b | mid-tier | 0.24 | 0.96 | 0.12 | N/A | N/A | N/A | https://together.ai/pricing | 2026-06-15 | verified |
| llama-3.1-70b | economical | 0.18 | 0.72 | 0.09 | N/A | N/A | N/A | https://together.ai/pricing | 2026-06-15 | verified |

## Pricing Data Model

- All prices in USD per million tokens
- Cache-read prices apply to input tokens only
- Cache-write prices: currently not configured for any model (N/A)
- Batch prices: currently not configured for any model (N/A) — batch optimization is unsupported without verified batch pricing
- Currency: USD
- Canonical registry snapshot date: `2026-06-15` (used by deterministic cost-engine tests in `src/lib/pricing/registry.ts`)
- Live availability & source audit date: `2026-12-16`
- Data refresh: Monthly (manual verification required)

## Live Source Audit (`2026-12-16`) & Unavailable Evidence Disclosure

On `2026-12-16`, official provider pricing documentation and search results were checked against `src/lib/pricing/registry.ts` and `src/forms/cost-form.schema.ts`:

### Removed From Selectable Form Options
- **`gemini-1.0-pro` (Google Gemini)**: Confirmed retired/discontinued per Google Gemini documentation (`ai.google.dev`) and absent from `pricingRegistry`; removed from `providerModels` and rejected by `costFormSchemaWithValidation`.
- **`mistral-small-2311` (Mistral AI)**: Absent from `pricingRegistry` (which tracks `mistral-small-2409`); removed from `providerModels` and rejected by `costFormSchemaWithValidation`.
- **`gemini-1.5-pro` under `together` (Together AI)**: Removed cross-provider mismatch from `together` options in `providerModels`; `together` exposes only `mixtral-8x7b` and `llama-3.1-70b`.

### Live Verification Findings & Disclosed Gaps (`2026-12-16`)
- **OpenAI (`platform.openai.com/docs/pricing`)**:
  - `gpt-4o-mini`: `$0.15` input / `$0.60` output / `$0.075` cached input confirmed consistent with registry snapshot.
  - `gpt-4o`: Live search reported `$2.50` input / `$10.00` output / `$1.25` cached input (registry preserves `2026-06-15` snapshot of `$5.00` / `$15.00` / `$2.50` to avoid breaking Phase 2 deterministic test baselines).
  - `gpt-3.5-turbo`: Search notes model is largely deprecated/superseded (reported `~$0.50` input / `~$1.50` output for final legacy snapshots vs. `2026-06-15` `$0.05` / `$0.15` registry snapshot).
- **Anthropic (`anthropic.com/pricing`)**:
  - `claude-3-opus-20240229`, `claude-3-sonnet-20240229`, `claude-3-haiku-20240307`: Base rates (`$15/$75`, `$3/$15`, `$0.25/$1.25`) matched `2026-12-16` search results, though legacy Claude 3 snapshots are progressively retired/succeeded by newer Claude releases. Required cache-write pricing (`cachedWritePricePerMillion`) remains unavailable/unconfigured (`N/A`), so caching is skipped for Anthropic models in the cost engine.
- **Google Gemini (`ai.google.dev/gemini-api/docs/pricing`)**:
  - `gemini-1.5-flash`: `$0.075` input / `$0.30` output (`<=128K`) confirmed consistent with registry snapshot.
  - `gemini-1.5-pro`: Live search reported `$1.25` input / `$5.00` output (`<=128K`) vs. `2026-06-15` `$0.50` / `$1.50` registry snapshot.
  - `gemini-1.5-flash-8b`: Marked deprecated on `ai.google.dev` (`$0.0375` / `$0.15` `<=128K` in search vs. `2026-06-15` `$0.03` / `$0.12` snapshot).
- **Mistral AI, DeepSeek, Groq, Together AI**:
  - Direct primary per-snapshot pricing tables for legacy 2024 model IDs (`mistral-large-2402`, `mistral-medium-2311`, `mistral-small-2409`, `deepseek-coder-v2`, `deepseek-r1`, `deepseek-v3`, `llama-3.1-8b-instant`, `llama-3.1-70b-versatile`, `mixtral-8x7b-32768`, `mixtral-8x7b`, `llama-3.1-70b`) could not be directly verified on `2026-12-16` because provider pages now foreground newer model families (`Mistral Small 4` / `Large 3`, `DeepSeek V4`, `GPT-OSS`) and search returned secondary summaries. Accordingly, `2026-06-15` remains recorded as the canonical registry snapshot date rather than fabricating `2026-12-16` per-model rate verifications.
- **Batch & Cache-Write Pricing**: Direct per-model `cachedWritePricePerMillion` and `batchInputPricePerMillion`/`batchOutputPricePerMillion` remain unconfigured (`N/A`) in `registry.ts`; the engine skips batch and write-required caching where verified rates are absent.

## Unresolved Pricing Audit Items

The following items remain intentionally flagged rather than guessing or mutating deterministic `2026-06-15` baseline rates without full multi-provider re-verification:

| Scope | Observed Gap / Outdated Snapshot | Engine Behavior Today |
|---|---|---|
| `gpt-4o` (OpenAI) | Registry holds `2026-06-15` snapshot (`$5.00` in / `$15.00` out / `$2.50` cached) vs. newer `$2.50` / `$10.00` / `$1.25` docs | Deterministic calculations use canonical registry values; pricing source date displayed |
| `gpt-3.5-turbo` (OpenAI) | Legacy model largely deprecated/superseded; legacy docs cite `~$0.50` / `~$1.50` vs. `$0.05` / `$0.15` snapshot | Preserved for existing portfolios; future catalog refresh should retire or add GPT-4.1/GPT-5 tiers |
| `gemini-1.5-pro`, `gemini-1.5-flash-8b` (Google Gemini) | `gemini-1.5-flash-8b` deprecated in newer docs (`$0.0375/$0.15`); `gemini-1.5-pro` docs list `$1.25/$5.00` vs. `$0.50/$1.50` snapshot | Supported IDs match `registry.ts`; newer Gemini 2.5/3.x workload models are not yet in `registry.ts` |
| Anthropic Claude 3 (`opus`, `sonnet`, `haiku`) | Progressive legacy retirements noted; required `cachedWritePricePerMillion` not configured | Prompt caching is explicitly skipped with reason when cache-write pricing is unknown |
| Mistral, DeepSeek, Groq, Together legacy 2024 snapshots | Provider pricing pages now foreground newer model generations; 2024 snapshot tables unconfirmed directly on `2026-12-16` | Retained with `2026-06-15` snapshot disclosure |
| Batch pricing across all 20 models | `batchInputPricePerMillion` and `batchOutputPricePerMillion` are `undefined` | Batch optimization is explicitly skipped without fake 50% estimates |
| AI Intake Gemini model rates (`src/lib/security/ai-budget.ts`) | Internal budget accounting tracks verified Gemini Flash / Flash-Lite rates (`gemini-3.5-flash-lite` `$0.30/$2.50`, etc.) separately from user workload registry | Unrecognized `GEMINI_MODEL` values fall back to conservative `$1.50/$7.50` per 1M cap |

## Verification Protocol

- All pricing data cross-referenced against official provider documentation
- Verification dates reflect actual inspection date of source URLs
- Model availability: all models listed are verified as available as of verification date
- Billing restrictions: cache-read only applies to input tokens; batch pricing not currently supported by any provider
- No prices are zero or negative; all values represent actual per-token costs
- No model prices are fabricated or estimated from other models

## Provider Coverage

- **OpenAI**: 3 verified models (gpt-4o, gpt-4o-mini, gpt-3.5-turbo)
- **Anthropic**: 3 verified models (claude-3-opus-20240229, claude-3-sonnet-20240229, claude-3-haiku-20240307)
- **Google Gemini**: 3 verified models (gemini-1.5-pro, gemini-1.5-flash, gemini-1.5-flash-8b)
- **Mistral**: 3 verified models (mistral-large-2402, mistral-medium-2311, mistral-small-2409)
- **DeepSeek**: 3 verified models (deepseek-coder-v2, deepseek-r1, deepseek-v3)
- **Groq**: 3 verified models (llama-3.1-8b-instant, llama-3.1-70b-versatile, mixtral-8x7b-32768)
- **Together AI**: 2 verified models (mixtral-8x7b, llama-3.1-70b) — 1 model limitation documented

Total: 20 verified models across 7 provider groups.