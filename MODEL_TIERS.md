# Model Tiers

## Overview
TokenWise AI classifies models into tiers based on capability, cost, and use case. This helps users make informed decisions about model selection for their workloads.

## Tier Definitions

### Frontier Tier
- **Purpose**: Cutting-edge models for highest-quality outputs
- **Models**:
  - OpenAI: gpt-4o
  - Anthropic: claude-3-opus-20240229
  - Google: gemini-1.5-pro
- **Use cases**: Complex reasoning, creative writing, critical business logic

### Good-Enough Tier
- **Purpose**: Balanced performance and cost for most applications
- **Models**:
  - OpenAI: gpt-4o-mini
  - Anthropic: claude-3-sonnet-20240229
  - Google: gemini-1.5-flash
- **Use cases**: Standard applications, routine analysis, general assistance

### Cheapest Tier
- **Purpose**: Cost-effective models for simple or high-volume workloads
- **Models**:
  - OpenAI: (no dedicated cheapest â€” use gpt-4o-mini)
  - Anthropic: claude-3-haiku-20240307
  - Google: gemini-1.0-pro
- **Use cases**: Simple Q&A, text classification, batch processing

## Model Registry
A complete provider/model registry is maintained independently of the workload Zod schema at `src/forms/cost-form.schema.ts`:
- `defaultModels`: UI pre-selection defaults per provider
- `providerModels`: Evidence-backed model options per provider
- `costFormSchema`: Zod schema with validation against the registry

## Tier Recommendations by Use Case
- **Chat/conversation**: Good-Enough tier (gpt-4o-mini or claude-3-haiku)
- **Code generation**: Frontier tier (gpt-4o or claude-3-sonnet)
- **Classification/extraction**: Good-Enough tier (any competent model)
- **Summarisation**: Good-Enough to Frontier depending on length/complexity
- **RAG/Q&A**: Good-Enough tier with context window consideration
- **Agentic/multi-step**: Frontier tier for reliable tool use
