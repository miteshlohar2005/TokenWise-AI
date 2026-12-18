# PRICING_SOURCES.md — Official Pricing Evidence & Verification

This document records the live-verified pricing data and historical archive maintained by TokenWise AI in [`src/lib/pricing/registry.ts`](file:///c:/Users/lohar/Desktop/TokenWise%20AI/src/lib/pricing/registry.ts) (`pricingVersion: "2026-12-18"`).

## Active Verified Model Pricing Table (19 Unique Models Across 7 Providers)

All prices are in USD per 1,000,000 tokens (`$/M`) verified on **2026-12-18** against official provider documentation.

### OpenAI (3 active verified models)

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Batch In/Out ($/M) | Min Prefix | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `gpt-6.3-astra` | flagship | 8.00 | 40.00 | 0.40 | 4.00 / 20.00 | 1,024 | 1,050,000 | [OpenAI Pricing](https://platform.openai.com/docs/pricing) & [Models](https://platform.openai.com/docs/models) |
| `gpt-6.2-sol` | mid-tier | 2.00 | 10.00 | 0.10 | 1.00 / 5.00 | 1,024 | 1,050,000 | [OpenAI Pricing](https://platform.openai.com/docs/pricing) & [Models](https://platform.openai.com/docs/models) |
| `gpt-6-luna` | economical | 0.10 | 0.50 | 0.01 | 0.05 / 0.25 | 1,024 | 1,050,000 | [OpenAI Pricing](https://platform.openai.com/docs/pricing) & [Models](https://platform.openai.com/docs/models) |

- **Long-context condition**: Requests > 272,000 input tokens apply tiered rates (`gpt-6.3-astra`: `$16.00/$60.00/$0.80`; `gpt-6.2-sol`: `$4.00/$15.00/$0.20`; `gpt-6-luna`: `$0.20/$0.75/$0.02`). Enforced deterministically via `resolvePricingForRequestLength`.

### Anthropic (3 active verified models)

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Cache-Write 5m ($/M) | Batch In/Out ($/M) | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `claude-opus-5-5` | flagship | 4.00 | 20.00 | 0.20 | 5.00 | 2.00 / 10.00 | 1,000,000 | [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing) & [Models](https://platform.claude.com/docs/en/models/overview) |
| `claude-sonnet-5-5` | mid-tier | 2.00 | 10.00 | 0.10 | 2.50 | 1.00 / 5.00 | 1,000,000 | [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing) & [Models](https://platform.claude.com/docs/en/models/overview) |
| `claude-haiku-5-5` | economical | 0.10 | 0.50 | 0.01 | 0.125 | 0.05 / 0.25 | 1,000,000 | [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing) & [Models](https://platform.claude.com/docs/en/models/overview) |

- **Long-context condition (`claude-haiku-5-5`)**: Prompts > 100,000 input tokens apply `$0.50/$2.50/$0.05` (`/M`).
- **Cache-write surcharge**: Explicitly accounts for 1.25x 5-minute TTL cache writes alongside cache reads (never assumed free).

### Google Gemini (3 active verified models)

| Model ID | Tier | Input ($/M) | Output ($/M) | Implicit Cache-Read ($/M) | Batch In/Out ($/M) | Min Prefix | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `gemini-4-hydrogen` | flagship | 1.50 | 7.50 | 0.075 (0 storage) | 0.75 / 3.75 | 4,096 | 1,048,576 | [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing) & [Models](https://ai.google.dev/gemini-api/docs/models) |
| `gemini-3.8-flash` | mid-tier | 0.75 | 3.75 | 0.075 (0 storage) | 0.375 / 1.875 | 4,096 | 1,048,576 | [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing) & [Models](https://ai.google.dev/gemini-api/docs/models) |
| `gemini-3.1-flash-lite` | economical | 0.25 | 1.50 | 0.025 (0 storage) | 0.125 / 0.75 | 4,096 | 1,048,576 | [Gemini Pricing](https://ai.google.dev/gemini-api/docs/pricing) & [Models](https://ai.google.dev/gemini-api/docs/models) |

- **Threshold & introductory rate disclosure**: Gemini implicit caching requires `>= 4,096` prefix tokens per request. `gemini-3.8-flash` `$0.75/$3.75` is an introductory rate valid through `2026-12-31`. Explicit context caching incurs hourly storage fees and is skipped unless cache storage duration is modeled.

### Mistral AI (3 active verified models)

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Batch In/Out ($/M) | Min Prefix | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `mistral-large-latest` | flagship | 0.70 | 2.10 | 0.07 | 0.35 / 1.05 | 64 | 1,000,000 | [Mistral Docs](https://docs.mistral.ai/) |
| `mistral-small-latest` | mid-tier | 0.15 | 0.60 | N/A | 0.075 / 0.30 | N/A | 256,000 | [Mistral Docs](https://docs.mistral.ai/) |
| `ministral-8b-latest` | economical | 0.15 | 0.15 | N/A | 0.075 / 0.075 | N/A | 256,000 | [Mistral Docs](https://docs.mistral.ai/) |

### DeepSeek (2 active verified models — unmet economical tier limitation)

| Model ID | Tier | Input Off-Peak ($/M) | Output Off-Peak ($/M) | Cache-Read ($/M) | Batch | Min Prefix | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `deepseek-v4-pro` | flagship | 0.66 | 1.98 | 0.022 | N/A | 1,024 | 1,000,000 | [DeepSeek Pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| `deepseek-flash` | mid-tier | 0.15 | 0.60 | 0.003 | N/A | 1,024 | 1,000,000 | [DeepSeek Pricing](https://api-docs.deepseek.com/quick_start/pricing) |

- **Limitation & Peak Window Disclosure**: DeepSeek API exposes 2 active models (`deepseek-v4-pro`, `deepseek-flash`). Peak Mon–Fri (`01:00–04:00` and `06:00–10:00 UTC`) is 2x (`$1.32/$3.96` and `$0.30/$1.20`). Rather than fabricating or duplicating a third model, `economical` is omitted on DeepSeek (`tierLimitationNote`).

### Groq (2 active self-serve production open-weight models — unmet economical tier limitation)

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Batch In/Out ($/M) | Combinable | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `openai/gpt-oss-120b` | flagship | 0.33 | 0.71 | 0.17 | 0.165 / 0.355 | No (exclusive) | 131,072 | [Groq Pricing](https://groq.com/pricing) & [Models](https://console.groq.com/docs/models) |
| `openai/gpt-oss-20b` | mid-tier | 0.17 | 0.36 | 0.09 | 0.085 / 0.18 | No (exclusive) | 131,072 | [Groq Pricing](https://groq.com/pricing) & [Models](https://console.groq.com/docs/models) |

- **Limitation & Discount Exclusivity Disclosure**: GroqCloud production Llama models moved to Contact Sales Enterprise pricing and Qwen3.8 is Preview only; rather than inventing a 3rd production model, Groq exposes 2 self-serve production models. Prompt caching and Batch API on Groq cannot be combined (`batchAndCachingCombinable: false`), so the cost engine selects the single larger non-overlapping discount.

### Together AI (3 distinct serverless open-weight models)

| Model ID | Tier | Input ($/M) | Output ($/M) | Cache-Read ($/M) | Batch | Min Prefix | Context | Source URL |
|---|---|---|---|---|---|---|---|---|
| `Qwen/Qwen4-Max` | flagship | 1.425 | 4.275 | 0.07125 | N/A | 1,024 | 1,000,000 | [Together Serverless](https://docs.together.ai/docs/serverless-models) |
| `deepseek-ai/DeepSeek-V4.1-Flash` | mid-tier | 0.30 | 1.20 | 0.006 | N/A | 1,024 | 1,000,000 | [Together Serverless](https://docs.together.ai/docs/serverless-models) |
| `Qwen/Qwen3.5-9B` | economical | 0.17 | 0.25 | N/A | N/A | N/A | 262,144 | [Together Serverless](https://docs.together.ai/docs/serverless-models) |

## Historical / Deprecated Archive (17 Models Excluded From Active Selection & Recommendations)

Historical models remain preserved separately in `pricingRegistry.historicalModels` for legacy draft attribution and historical saved reports without silent substitution:
- **OpenAI**: `gpt-4o` (deprecated), `gpt-4o-mini` (deprecated), `gpt-3.5-turbo` (retired)
- **Anthropic**: `claude-3-opus-20240229` (retired), `claude-3-sonnet-20240229` (retired), `claude-3-haiku-20240307` (retired)
- **Google Gemini**: `gemini-1.5-pro` (retired), `gemini-1.5-flash` (retired), `gemini-1.5-flash-8b` (retired)
- **Mistral AI**: `mistral-large-2402` (retired), `mistral-medium-2311` (retired), `mistral-small-2409` (legacy)
- **DeepSeek**: `deepseek-v3` (retired), `deepseek-r1` (retired), `deepseek-coder-v2` (retired)
- **Together AI**: `mixtral-8x7b` (legacy), `llama-3.1-70b` (legacy)
