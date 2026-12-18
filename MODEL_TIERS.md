# MODEL_TIERS.md — Model Tiers & Task Suitability

## Overview

TokenWise AI classifies **19 active verified models across 7 provider groups** in [`src/lib/pricing/registry.ts`](file:///c:/Users/lohar/Desktop/TokenWise%20AI/src/lib/pricing/registry.ts) across **flagship**, **mid-tier**, and **economical** capability bands. Historical and retired models (17 entries) live in `historicalModels` and are strictly excluded from active model selectors and optimization recommendations.

## Tier Definitions & Quality Floors

| Quality Requirement | Allowed Candidate Tiers | Routing & Substitution Behavior |
|---|---|---|
| `frontier` | `flagship` only | Never downgrades to `mid-tier` or `economical` |
| `good-enough` | `flagship` or `mid-tier` | Applies 80/20 intelligent routing (`20%` flagship / `80%` mid-tier) on complex tasks (`code-generation`, `rag`, `agentic`), or 100% mid-tier substitution otherwise |
| `cheapest` | `mid-tier` or `economical` | Applies 100% substitution to the lowest-cost task-compatible model; flagship excluded |

## Active Provider Tiers (19 Unique Active Models Across 7 Providers)

| Provider | Flagship | Mid-Tier | Economical | Limitation / Notes |
|---|---|---|---|---|
| **OpenAI** | `gpt-6.3-astra` ($8.00 / $40.00) | `gpt-6.2-sol` ($2.00 / $10.00) | `gpt-6-luna` ($0.10 / $0.50) | Tiered >272k context pricing active |
| **Anthropic** | `claude-opus-5-5` ($4.00 / $20.00) | `claude-sonnet-5-5` ($2.00 / $10.00) | `claude-haiku-5-5` ($0.10 / $0.50) | Explicit 5-min cache-write charges (`1.25x`) |
| **Google Gemini** | `gemini-4-hydrogen` ($1.50 / $7.50) | `gemini-3.8-flash` ($0.75 / $3.75) | `gemini-3.1-flash-lite` ($0.25 / $1.50) | Implicit caching `>= 4,096` tokens, zero storage fee |
| **Mistral AI** | `mistral-large-latest` ($0.70 / $2.10) | `mistral-small-latest` ($0.15 / $0.60) | `ministral-8b-latest` ($0.15 / $0.15) | Large caches at 64-token prefix blocks |
| **DeepSeek** | `deepseek-v4-pro` ($0.66 / $1.98) | `deepseek-flash` ($0.15 / $0.60) | — (unmet: only 2 active models) | Off-peak rates (`2x` during peak UTC windows) |
| **Groq** | `openai/gpt-oss-120b` ($0.33 / $0.71) | `openai/gpt-oss-20b` ($0.17 / $0.36) | — (unmet: only 2 self-serve prod models) | Cache and batch cannot be combined |
| **Together AI** | `Qwen/Qwen4-Max` ($1.425 / $4.275) | `deepseek-ai/DeepSeek-V4.1-Flash` ($0.30 / $1.20) | `Qwen/Qwen3.5-9B` ($0.17 / $0.25) | Strictly unique serverless models (no duplicate Llama) |

## Task-Specific Capability Placement Matrix

Capabilities follow conservative official model positioning so economical lightweight models are never recommended for unsupported agentic or long-context coding workflows:

- **`agentic` (Multi-step tool use)**: Excluded from economical models (`gpt-6-luna`, `claude-haiku-5-5`, `gemini-3.1-flash-lite`, `ministral-8b-latest`, `Qwen/Qwen3.5-9B`) and mid-tier `deepseek-flash` / `openai/gpt-oss-20b` / `mistral-small-latest` / `deepseek-ai/DeepSeek-V4.1-Flash` unless flagged as flagship or frontier-capable (`gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5-5`, `claude-sonnet-5-5`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `mistral-large-latest`, `deepseek-v4-pro`, `openai/gpt-oss-120b`, `Qwen/Qwen4-Max`).
- **`rag` (Retrieval-augmented Q&A)**: Requires strong citation grounding; excludes economical nano/8B models (`claude-haiku-5-5`, `gemini-3.1-flash-lite`, `ministral-8b-latest`, `Qwen/Qwen3.5-9B`, `openai/gpt-oss-20b`).
- **`code-generation`**: Supported across all flagship and mid-tier models plus `gpt-6-luna` and `claude-haiku-5-5`; excluded from `gemini-3.1-flash-lite`, `ministral-8b-latest`, and `Qwen/Qwen3.5-9B`.
- **`chat`, `classification`, `summarisation`**: Supported across all 19 active verified models subject to `contextWindow` and `maxOutputTokens` constraints.

## Context Window, Token Output & Feature Guards

- **Context & Max Output Validation**: Rejects workloads exceeding `contextWindow` or `maxOutputTokens` before cost estimation.
- **Provider-Aware Lookup**: `pricingRegistry.getModel(modelId, provider)` matches `(provider, modelId)` within active verified entries only.
- **Non-Overlapping Disclosed Savings**: Batch and caching apply strictly where verified; mutually exclusive discounts on Groq pick the higher net reduction; cent-exact ledger allocation (`allocateCentsExactly`) reconciles `baseline - optimized === monthlySavings` exactly.
