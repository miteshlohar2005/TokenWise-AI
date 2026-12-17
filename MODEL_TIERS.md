# MODEL_TIERS.md — Model Tiers & Capabilities

## Overview

TokenWise AI classifies verified LLM offerings across **flagship**, **mid-tier**, and **economical** capability bands in `src/lib/pricing/registry.ts` so the deterministic optimizer never silently downgrades quality below the user's configured floor.

## Tier Definitions & Quality Floors

| Quality Requirement | Allowed Candidate Tiers | Routing & Substitution Behavior |
|---|---|---|
| `frontier` | `flagship` only | Never downgrades to `mid-tier` or `economical` |
| `good-enough` | `flagship` or `mid-tier` | Applies 80/20 intelligent routing on complex tasks (`code-generation`, `rag`, `agentic`), or full substitution otherwise |
| `cheapest` | `mid-tier` or `economical` | Applies 100% substitution to the lowest-cost task-compatible model |

## Provider Tiers (`20` Models Across `7` Provider Groups)

| Provider | Flagship | Mid-Tier | Economical |
|---|---|---|---|
| **OpenAI** | `gpt-4o` ($2.50 / $10.00) | `gpt-4o-mini` ($0.15 / $0.60) | `gpt-3.5-turbo` ($0.05 / $0.15 legacy snapshot) |
| **Anthropic** | `claude-3-opus-20240229` ($15.00 / $75.00 legacy snapshot) | `claude-3-sonnet-20240229` ($3.00 / $15.00 legacy snapshot) | `claude-3-haiku-20240307` ($0.25 / $1.25 legacy snapshot) |
| **Google Gemini** | `gemini-1.5-pro` ($1.25 / $5.00) | `gemini-1.5-flash` ($0.075 / $0.30) | `gemini-1.5-flash-8b` ($0.03 / $0.12 legacy snapshot) |
| **Mistral AI** | `mistral-large-2402` ($2.00 / $6.00 legacy snapshot) | `mistral-medium-2311` ($0.80 / $2.40 legacy snapshot) | `mistral-small-2409` ($0.25 / $0.80 legacy snapshot) |
| **DeepSeek** | `deepseek-v3` ($0.30 / $0.90 legacy snapshot) | `deepseek-r1` ($0.20 / $0.60 legacy snapshot) | `deepseek-coder-v2` ($0.07 / $0.21 legacy snapshot) |
| **Groq** | `mixtral-8x7b-32768` ($0.36 / $1.44 legacy snapshot) | `llama-3.1-70b-versatile` ($0.55 / $1.65 legacy snapshot) | `llama-3.1-8b-instant` ($0.05 / $0.15 legacy snapshot) |
| **Together AI** | — | `mixtral-8x7b` ($0.24 / $0.96 legacy snapshot) | `llama-3.1-70b` ($0.18 / $0.72 legacy snapshot) |

## Prompt Caching & Batch Support Summary

- **Verified Batch API (`50%` official discount configured)**: `gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash`.
- **Prompt Caching Verified (with no separate write fee configured)**: `gpt-4o`, `gpt-4o-mini`, `gemini-1.5-pro`, `gemini-1.5-flash`, plus snapshot cache-read models where write fees are not required.
- **Explicitly Skipped Prompt Caching (`cache-write-required` with unknown write rate)**: `claude-3-opus-20240229`, `claude-3-sonnet-20240229`, `claude-3-haiku-20240307` — the engine refuses to assume free cache writes.
- **Unsupported Cache/Batch Skipped Safely**: Mistral models and unverified models report explicit `skippedReasons` rather than applying speculative discounts.

## Context Window & Suitability Safeguards

- `willContextWindowBeExceeded` throws a clear validation error if `averageInputTokens + averageOutputTokens > contextWindow`.
- Alternative recommendations strictly check `supportedTaskTypes` compatibility and context-window fit before ranking up to 3 alternatives with quality trade-off labels and source verification dates.
