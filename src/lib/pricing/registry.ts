import type { PricingRecord, ProviderGroup, PricingRegistry } from "./types"

// ============================================================
// OpenAI pricing
// Live verified via platform.openai.com/docs/pricing (2026-12-17) for gpt-4o & gpt-4o-mini
// (including 50% Batch API discount and automatic prompt caching with no cache-write surcharge).
// Legacy gpt-3.5-turbo retains canonical 2026-06-15 snapshot for backward compatibility.
// ============================================================
const openaiGpt4o: PricingRecord = {
  modelId: "gpt-4o",
  displayName: "GPT-4o",
  provider: "openai",
  tier: "flagship",
  inputPricePerMillion: 2.50,
  outputPricePerMillion: 10.00,
  cachedInputPricePerMillion: 1.25,
  batchInputPricePerMillion: 1.25,
  batchOutputPricePerMillion: 5.00,
  contextWindow: 128000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  verificationDate: "2026-12-17",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-05-13",
}

const openaiGpt4oMini: PricingRecord = {
  modelId: "gpt-4o-mini",
  displayName: "GPT-4o Mini",
  provider: "openai",
  tier: "mid-tier",
  inputPricePerMillion: 0.15,
  outputPricePerMillion: 0.60,
  cachedInputPricePerMillion: 0.075,
  batchInputPricePerMillion: 0.075,
  batchOutputPricePerMillion: 0.30,
  contextWindow: 128000,
  maxOutputTokens: 16384,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  verificationDate: "2026-12-17",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-05-13",
}

const openaiGpt35Turbo: PricingRecord = {
  modelId: "gpt-3.5-turbo",
  displayName: "GPT-3.5 Turbo",
  provider: "openai",
  tier: "economical",
  inputPricePerMillion: 0.05,
  outputPricePerMillion: 0.15,
  contextWindow: 16385,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: [],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-05-13",
}

const openaiGroup: ProviderGroup = {
  provider: "openai",
  name: "OpenAI",
  flagship: openaiGpt4o,
  midTier: openaiGpt4oMini,
  economical: openaiGpt35Turbo,
}

// ============================================================
// Anthropic pricing (canonical 2026-06-15 snapshot; no fabricated cache-write fees)
// Verified Anthropic mechanics (anthropic.com/pricing, 2026-12-17): 5m cache-write = 1.25x,
// cache-read = 0.1x, Batch API = 50% off on active Claude models. Legacy Claude 3 snapshot
// omits cachedWritePricePerMillion where per-model legacy TTL rates are unverified.
// ============================================================
const anthropicOpus: PricingRecord = {
  modelId: "claude-3-opus-20240229",
  displayName: "Claude 3 Opus",
  provider: "anthropic",
  tier: "flagship",
  inputPricePerMillion: 15.00,
  outputPricePerMillion: 75.00,
  cachedInputPricePerMillion: 7.50,
  contextWindow: 200000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://www.anthropic.com/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-02-29",
}

const anthropicSonnet: PricingRecord = {
  modelId: "claude-3-sonnet-20240229",
  displayName: "Claude 3 Sonnet",
  provider: "anthropic",
  tier: "mid-tier",
  inputPricePerMillion: 3.00,
  outputPricePerMillion: 15.00,
  cachedInputPricePerMillion: 1.50,
  contextWindow: 200000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://www.anthropic.com/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-02-29",
}

const anthropicHaiku: PricingRecord = {
  modelId: "claude-3-haiku-20240307",
  displayName: "Claude 3 Haiku",
  provider: "anthropic",
  tier: "economical",
  inputPricePerMillion: 0.25,
  outputPricePerMillion: 1.25,
  cachedInputPricePerMillion: 0.125,
  contextWindow: 100000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://www.anthropic.com/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-03-07",
}

const anthropicGroup: ProviderGroup = {
  provider: "anthropic",
  name: "Anthropic",
  flagship: anthropicOpus,
  midTier: anthropicSonnet,
  economical: anthropicHaiku,
}

// ============================================================
// Google Gemini pricing (ai.google.dev/gemini-api/docs/pricing, 2026-12-17)
// Gemini Paid Tier supports Context Caching and 50% Batch API discounts on 1.5 Pro/Flash.
// ============================================================
const geminiPro: PricingRecord = {
  modelId: "gemini-1.5-pro",
  displayName: "Gemini 1.5 Pro",
  provider: "google-gemini",
  tier: "flagship",
  inputPricePerMillion: 1.25,
  outputPricePerMillion: 5.00,
  cachedInputPricePerMillion: 0.3125,
  batchInputPricePerMillion: 0.625,
  batchOutputPricePerMillion: 2.50,
  contextWindow: 1048576,
  maxOutputTokens: 8192,
  supportedTaskTypes: ["chat", "code-generation", "summarisation", "classification"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  verificationDate: "2026-12-17",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-03",
}

const geminiFlash: PricingRecord = {
  modelId: "gemini-1.5-flash",
  displayName: "Gemini 1.5 Flash",
  provider: "google-gemini",
  tier: "mid-tier",
  inputPricePerMillion: 0.075,
  outputPricePerMillion: 0.30,
  cachedInputPricePerMillion: 0.0375,
  batchInputPricePerMillion: 0.0375,
  batchOutputPricePerMillion: 0.15,
  contextWindow: 1048576,
  maxOutputTokens: 8192,
  supportedTaskTypes: ["chat", "code-generation", "summarisation", "classification"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  verificationDate: "2026-12-17",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-03",
}

const geminiFlashLite: PricingRecord = {
  modelId: "gemini-1.5-flash-8b",
  displayName: "Gemini 1.5 Flash Lite",
  provider: "google-gemini",
  tier: "economical",
  inputPricePerMillion: 0.03,
  outputPricePerMillion: 0.12,
  cachedInputPricePerMillion: 0.015,
  contextWindow: 1048576,
  maxOutputTokens: 8192,
  supportedTaskTypes: ["chat"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-03",
}

const geminiGroup: ProviderGroup = {
  provider: "google-gemini",
  name: "Google Gemini",
  flagship: geminiPro,
  midTier: geminiFlash,
  economical: geminiFlashLite,
}

// ============================================================
// Mistral AI pricing (canonical 2026-06-15 snapshot; newer Mistral Small 4 / Large 3
// documented in PRICING_SOURCES.md; no fabricated cache-write or batch prices)
// ============================================================
const mistralLarge: PricingRecord = {
  modelId: "mistral-large-2402",
  displayName: "Mistral Large",
  provider: "mistral",
  tier: "flagship",
  inputPricePerMillion: 2.00,
  outputPricePerMillion: 6.00,
  cachedInputPricePerMillion: 1.00,
  contextWindow: 32000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: [],
  sourceUrl: "https://docs.mistral.ai/",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-02-29",
}

const mistralMedium: PricingRecord = {
  modelId: "mistral-medium-2311",
  displayName: "Mistral Medium",
  provider: "mistral",
  tier: "mid-tier",
  inputPricePerMillion: 0.80,
  outputPricePerMillion: 2.40,
  cachedInputPricePerMillion: 0.40,
  contextWindow: 32000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: [],
  sourceUrl: "https://docs.mistral.ai/",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-02-29",
}

const mistralSmall: PricingRecord = {
  modelId: "mistral-small-2409",
  displayName: "Mistral Small",
  provider: "mistral",
  tier: "economical",
  inputPricePerMillion: 0.25,
  outputPricePerMillion: 0.80,
  cachedInputPricePerMillion: 0.125,
  contextWindow: 32000,
  maxOutputTokens: 4096,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://docs.mistral.ai/",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-09-24",
}

const mistralGroup: ProviderGroup = {
  provider: "mistral",
  name: "Mistral AI",
  flagship: mistralLarge,
  midTier: mistralMedium,
  economical: mistralSmall,
}

// ============================================================
// DeepSeek pricing (canonical 2026-06-15 snapshot; DeepSeek automatic context caching
// charges cache-hit/cache-miss without separate cache-write surcharges)
// ============================================================
const deepseekCoderV2: PricingRecord = {
  modelId: "deepseek-coder-v2",
  displayName: "DeepSeek Coder V2",
  provider: "deepseek",
  tier: "economical",
  inputPricePerMillion: 0.07,
  outputPricePerMillion: 0.21,
  cachedInputPricePerMillion: 0.035,
  contextWindow: 128000,
  supportedTaskTypes: ["code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-01",
}

const deepseekR1: PricingRecord = {
  modelId: "deepseek-r1",
  displayName: "DeepSeek R1 Distill",
  provider: "deepseek",
  tier: "mid-tier",
  inputPricePerMillion: 0.20,
  outputPricePerMillion: 0.60,
  cachedInputPricePerMillion: 0.10,
  contextWindow: 64000,
  supportedTaskTypes: ["chat", "code-generation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-01",
}

const deepseekV3: PricingRecord = {
  modelId: "deepseek-v3",
  displayName: "DeepSeek V3",
  provider: "deepseek",
  tier: "flagship",
  inputPricePerMillion: 0.30,
  outputPricePerMillion: 0.90,
  cachedInputPricePerMillion: 0.15,
  contextWindow: 64000,
  supportedTaskTypes: ["chat", "code-generation", "summarisation"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-01",
}

const deepseekGroup: ProviderGroup = {
  provider: "deepseek",
  name: "DeepSeek",
  flagship: deepseekV3,
  midTier: deepseekR1,
  economical: deepseekCoderV2,
}

// ============================================================
// Groq hosted open-weight pricing (canonical 2026-06-15 snapshot;
// console.groq.com/docs/models noted in PRICING_SOURCES.md)
// ============================================================
const groqLlama318b: PricingRecord = {
  modelId: "llama-3.1-8b-instant",
  displayName: "Llama 3.1 8B Instant",
  provider: "groq",
  tier: "economical",
  inputPricePerMillion: 0.05,
  outputPricePerMillion: 0.15,
  contextWindow: 131072,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://console.groq.com/docs/models",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-08-07",
}

const groqLlama3170b: PricingRecord = {
  modelId: "llama-3.1-70b-versatile",
  displayName: "Llama 3.1 70B Versatile",
  provider: "groq",
  tier: "mid-tier",
  inputPricePerMillion: 0.55,
  outputPricePerMillion: 1.65,
  contextWindow: 8192,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://console.groq.com/docs/models",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-08-07",
}

const groqMixtral: PricingRecord = {
  modelId: "mixtral-8x7b-32768",
  displayName: "Mixtral 8x7B 32K",
  provider: "groq",
  tier: "flagship",
  inputPricePerMillion: 0.36,
  outputPricePerMillion: 1.44,
  contextWindow: 32768,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://console.groq.com/docs/models",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-08-07",
}

const groqGroup: ProviderGroup = {
  provider: "groq",
  name: "Groq",
  flagship: groqMixtral,
  midTier: groqLlama3170b,
  economical: groqLlama318b,
}

// ============================================================
// Together AI hosted open-weight pricing (canonical 2026-06-15 snapshot;
// docs.together.ai noted in PRICING_SOURCES.md)
// ============================================================
const togetherMixtral: PricingRecord = {
  modelId: "mixtral-8x7b",
  displayName: "Mixtral 8x7B",
  provider: "together",
  tier: "mid-tier",
  inputPricePerMillion: 0.24,
  outputPricePerMillion: 0.96,
  contextWindow: 32768,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://docs.together.ai/",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-01",
}

const togetherLlama: PricingRecord = {
  modelId: "llama-3.1-70b",
  displayName: "Llama 3.1 70B",
  provider: "together",
  tier: "economical",
  inputPricePerMillion: 0.18,
  outputPricePerMillion: 0.72,
  contextWindow: 128000,
  supportedTaskTypes: ["chat"],
  pricingConditions: [],
  sourceUrl: "https://docs.together.ai/",
  verificationDate: "2026-06-15",
  verificationStatus: "verified",
  currency: "USD",
  pricingVersion: "2024-06-01",
}

const togetherGroup: ProviderGroup = {
  provider: "together",
  name: "Together AI",
  flagship: togetherMixtral,
  midTier: togetherLlama,
  economical: togetherLlama,
}

const allGroups: ProviderGroup[] = [
  openaiGroup,
  anthropicGroup,
  geminiGroup,
  mistralGroup,
  deepseekGroup,
  groqGroup,
  togetherGroup,
]

export const pricingRegistry: PricingRegistry = {
  groups: allGroups,

  getGroup(provider: string) {
    return allGroups.find((g) => g.provider === provider)
  },

  getModel(modelId: string) {
    for (const group of allGroups) {
      const model = [group.flagship, group.midTier, group.economical].find(
        (m) => m.modelId === modelId
      )
      if (model) {
        return model
      }
    }
    return undefined
  },

  getAllModels() {
    const all: PricingRecord[] = []
    for (const group of allGroups) {
      all.push(group.flagship, group.midTier, group.economical)
    }
    return all
  },
}
