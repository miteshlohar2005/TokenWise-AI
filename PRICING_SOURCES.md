# PRICING_SOURCES.md — Pricing Evidence and Verification

This document records verified pricing data sources and intentional audit disclosures used by TokenWise AI (`src/lib/pricing/registry.ts`).

## Model Pricing Table (Canonical Registry)

### OpenAI

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `gpt-4o` | flagship | 2.50 | 10.00 | 1.25 | 0 (no separate write surcharge) | 1.25 | 5.00 | https://openai.com/api/pricing/ | 2026-12-17 | verified |
| `gpt-4o-mini` | mid-tier | 0.15 | 0.60 | 0.075 | 0 (no separate write surcharge) | 0.075 | 0.30 | https://openai.com/api/pricing/ | 2026-12-17 | verified |
| `gpt-3.5-turbo` | economical | 0.05 | 0.15 | 0.025 | N/A | N/A | N/A | https://openai.com/api/pricing/ | 2026-06-15 | legacy-snapshot |

### Anthropic

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `claude-3-opus-20240229` | flagship | 15.00 | 75.00 | 7.50 | N/A (`cache-write-required`) | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | legacy-snapshot |
| `claude-3-sonnet-20240229` | mid-tier | 3.00 | 15.00 | 1.50 | N/A (`cache-write-required`) | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | legacy-snapshot |
| `claude-3-haiku-20240307` | economical | 0.25 | 1.25 | 0.125 | N/A (`cache-write-required`) | N/A | N/A | https://www.anthropic.com/pricing | 2026-06-15 | legacy-snapshot |

### Google Gemini

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `gemini-1.5-pro` | flagship | 1.25 | 5.00 | 0.3125 | N/A | 0.625 | 2.50 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-17 | verified |
| `gemini-1.5-flash` | mid-tier | 0.075 | 0.30 | 0.0375 | N/A | 0.0375 | 0.15 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-17 | verified |
| `gemini-1.5-flash-8b` | economical | 0.03 | 0.12 | 0.015 | N/A | N/A | N/A | https://ai.google.dev/gemini-api/docs/pricing | 2026-06-15 | legacy-snapshot |

### Mistral AI

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `mistral-large-2402` | flagship | 2.00 | 6.00 | N/A | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | legacy-snapshot |
| `mistral-medium-2311` | mid-tier | 0.80 | 2.40 | N/A | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | legacy-snapshot |
| `mistral-small-2409` | economical | 0.25 | 0.80 | N/A | N/A | N/A | N/A | https://mistral.ai/pricing | 2026-06-15 | legacy-snapshot |

### DeepSeek

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `deepseek-coder-v2` | economical | 0.07 | 0.21 | 0.035 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | legacy-snapshot |
| `deepseek-r1` | mid-tier | 0.20 | 0.60 | 0.10 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | legacy-snapshot |
| `deepseek-v3` | flagship | 0.30 | 0.90 | 0.15 | N/A | N/A | N/A | https://api-docs.deepseek.com/quick_start/pricing | 2026-06-15 | legacy-snapshot |

### Groq

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `llama-3.1-8b-instant` | economical | 0.05 | 0.15 | 0.025 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | legacy-snapshot |
| `llama-3.1-70b-versatile` | mid-tier | 0.55 | 1.65 | 0.275 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | legacy-snapshot |
| `mixtral-8x7b-32768` | flagship | 0.36 | 1.44 | 0.18 | N/A | N/A | N/A | https://groq.com/pricing | 2026-06-15 | legacy-snapshot |

### Together AI

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write ($/M) | Batch Input ($/M) | Batch Output ($/M) | Source URL | Verification Date | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `mixtral-8x7b` | mid-tier | 0.24 | 0.96 | 0.12 | N/A | N/A | N/A | https://together.ai/pricing | 2026-06-15 | legacy-snapshot |
| `llama-3.1-70b` | economical | 0.18 | 0.72 | 0.09 | N/A | N/A | N/A | https://together.ai/pricing | 2026-06-15 | legacy-snapshot |

**Total**: 20 models across 7 provider groups.

## Cost Engine Guardrails & Pricing Rules

- **No invented cache-write surcharges**: Only providers that explicitly require separate cache-write fees (`cache-write-required`) block caching when `cachedWritePricePerMillion` is undefined. Providers with free cache writes (OpenAI, Gemini implicit/storage-free models where applicable) do not invent fabricated write multipliers.
- **No fabricated batch discounts**: Batch optimization runs strictly on models with verified `batchInputPricePerMillion` and `batchOutputPricePerMillion` (`gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash`). Unsupported models explicitly report skipped batch optimization in `skippedReasons`.
- **Legacy snapshot disclosure**: Earlier legacy identifiers (`gpt-3.5-turbo`, `claude-3-*`, `mistral-*-2311/2402/2409`, `deepseek-*`, `llama-3.1-*`, `mixtral-*`) retain their canonical `2026-06-15` snapshot rates and dates for backward portfolio compatibility rather than guessing newer unverified provider replacements.
