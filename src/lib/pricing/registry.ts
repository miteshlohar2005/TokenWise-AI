import type { PricingRecord, ProviderGroup, PricingRegistry } from "./types";

// ============================================================
// Active Verified Pricing Registry — Updated 2026-12-18
// Official sources verified on 2026-12-18:
// - OpenAI:      https://platform.openai.com/docs/pricing & /docs/models
// - Anthropic:   https://platform.claude.com/docs/en/about-claude/pricing & /models/overview
// - Gemini:      https://ai.google.dev/gemini-api/docs/pricing & /docs/models
// - Mistral:     https://docs.mistral.ai/
// - DeepSeek:    https://api-docs.deepseek.com/quick_start/pricing
// - Groq:        https://console.groq.com/docs/models & https://groq.com/pricing
// - Together AI: https://docs.together.ai/docs/serverless-models
//
// Historical/deprecated models (gpt-4o, gpt-4o-mini, gpt-3.5-turbo,
// claude-3-*, gemini-1.5-*, mistral-*-2311/2402/2409, deepseek-v3/r1/coder-v2,
// mixtral-8x7b, llama-3.1-70b) are separated into `historicalModels` and
// excluded from active dropdowns and recommendations.
// ============================================================

// ── 1. OpenAI (3 active verified models) ─────────────────────
const openaiGpt63Astra: PricingRecord = {
  modelId: "gpt-6.3-astra",
  displayName: "GPT-6.3 Astra",
  provider: "openai",
  tier: "flagship",
  inputPricePerMillion: 8.0,
  outputPricePerMillion: 40.0,
  cachedInputPricePerMillion: 0.4,
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 4.0,
  batchOutputPricePerMillion: 20.0,
  batchAndCachingCombinable: true,
  longContextThresholdTokens: 272000,
  longContextInputPricePerMillion: 16.0,
  longContextOutputPricePerMillion: 60.0,
  longContextCachedInputPricePerMillion: 0.8,
  contextWindow: 1050000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "long-context-tiered"],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  availabilitySourceUrl: "https://platform.openai.com/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const openaiGpt62Sol: PricingRecord = {
  modelId: "gpt-6.2-sol",
  displayName: "GPT-6.2 Sol",
  provider: "openai",
  tier: "mid-tier",
  inputPricePerMillion: 2.0,
  outputPricePerMillion: 10.0,
  cachedInputPricePerMillion: 0.1,
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 1.0,
  batchOutputPricePerMillion: 5.0,
  batchAndCachingCombinable: true,
  longContextThresholdTokens: 272000,
  longContextInputPricePerMillion: 4.0,
  longContextOutputPricePerMillion: 15.0,
  longContextCachedInputPricePerMillion: 0.2,
  contextWindow: 1050000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "long-context-tiered"],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  availabilitySourceUrl: "https://platform.openai.com/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const openaiGpt6Luna: PricingRecord = {
  modelId: "gpt-6-luna",
  displayName: "GPT-6 Luna",
  provider: "openai",
  tier: "economical",
  inputPricePerMillion: 0.1,
  outputPricePerMillion: 0.5,
  cachedInputPricePerMillion: 0.01,
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 0.05,
  batchOutputPricePerMillion: 0.25,
  batchAndCachingCombinable: true,
  longContextThresholdTokens: 272000,
  longContextInputPricePerMillion: 0.2,
  longContextOutputPricePerMillion: 0.75,
  longContextCachedInputPricePerMillion: 0.02,
  contextWindow: 1050000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag"],
  pricingConditions: ["cache-read-available", "long-context-tiered"],
  sourceUrl: "https://platform.openai.com/docs/pricing",
  availabilitySourceUrl: "https://platform.openai.com/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const openaiGroup: ProviderGroup = {
  provider: "openai",
  name: "OpenAI",
  flagship: openaiGpt63Astra,
  midTier: openaiGpt62Sol,
  economical: openaiGpt6Luna,
  models: [openaiGpt63Astra, openaiGpt62Sol, openaiGpt6Luna],
};

// ── 2. Anthropic (3 active verified models) ──────────────────
const anthropicOpus55: PricingRecord = {
  modelId: "claude-opus-5-5",
  displayName: "Claude Opus 5.5",
  provider: "anthropic",
  tier: "flagship",
  inputPricePerMillion: 4.0,
  outputPricePerMillion: 20.0,
  cachedInputPricePerMillion: 0.2, // 0.05x verified on Opus 5.5
  cachedWritePricePerMillion: 5.0, // 1.25x (5-minute TTL)
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 2.0,
  batchOutputPricePerMillion: 10.0,
  batchAndCachingCombinable: true,
  contextWindow: 1000000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "cache-write-required"],
  sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  availabilitySourceUrl: "https://platform.claude.com/docs/en/models/overview",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const anthropicSonnet55: PricingRecord = {
  modelId: "claude-sonnet-5-5",
  displayName: "Claude Sonnet 5.5",
  provider: "anthropic",
  tier: "mid-tier",
  inputPricePerMillion: 2.0,
  outputPricePerMillion: 10.0,
  cachedInputPricePerMillion: 0.1, // 0.05x verified on Sonnet 5.5
  cachedWritePricePerMillion: 2.5, // 1.25x (5-minute TTL)
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 1.0,
  batchOutputPricePerMillion: 5.0,
  batchAndCachingCombinable: true,
  contextWindow: 1000000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "cache-write-required"],
  sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  availabilitySourceUrl: "https://platform.claude.com/docs/en/models/overview",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const anthropicHaiku55: PricingRecord = {
  modelId: "claude-haiku-5-5",
  displayName: "Claude Haiku 5.5",
  provider: "anthropic",
  tier: "economical",
  inputPricePerMillion: 0.1,
  outputPricePerMillion: 0.5,
  cachedInputPricePerMillion: 0.01, // 0.1x on <=100k prompts
  cachedWritePricePerMillion: 0.125, // 1.25x (5-minute TTL)
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 0.05,
  batchOutputPricePerMillion: 0.25,
  batchAndCachingCombinable: true,
  longContextThresholdTokens: 100000,
  longContextInputPricePerMillion: 0.5,
  longContextOutputPricePerMillion: 2.5,
  longContextCachedInputPricePerMillion: 0.05,
  contextWindow: 1000000,
  maxOutputTokens: 128000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation"],
  pricingConditions: ["cache-read-available", "cache-write-required", "long-context-tiered"],
  sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  availabilitySourceUrl: "https://platform.claude.com/docs/en/models/overview",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const anthropicGroup: ProviderGroup = {
  provider: "anthropic",
  name: "Anthropic",
  flagship: anthropicOpus55,
  midTier: anthropicSonnet55,
  economical: anthropicHaiku55,
  models: [anthropicOpus55, anthropicSonnet55, anthropicHaiku55],
};

// ── 3. Google Gemini (3 active verified models) ──────────────
const gemini4Hydrogen: PricingRecord = {
  modelId: "gemini-4-hydrogen",
  displayName: "Gemini 4 Hydrogen",
  provider: "google-gemini",
  tier: "flagship",
  inputPricePerMillion: 1.5,
  outputPricePerMillion: 7.5,
  cachedInputPricePerMillion: 0.075, // 95% discount via implicit durable caching (no storage fee)
  cacheStoragePricePerMillionPerHour: 0,
  minCacheablePrefixTokens: 4096,
  batchInputPricePerMillion: 0.75,
  batchOutputPricePerMillion: 3.75,
  batchAndCachingCombinable: true,
  contextWindow: 1048576,
  maxOutputTokens: 64100,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "implicit-cache-4096-min"],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const gemini38Flash: PricingRecord = {
  modelId: "gemini-3.8-flash",
  displayName: "Gemini 3.8 Flash",
  provider: "google-gemini",
  tier: "mid-tier",
  inputPricePerMillion: 0.75, // Introductory rate valid through 2026-12-31 ($1.50 from 2027-01-01)
  outputPricePerMillion: 3.75,
  cachedInputPricePerMillion: 0.075, // 90% discount via implicit caching
  cacheStoragePricePerMillionPerHour: 0,
  minCacheablePrefixTokens: 4096,
  batchInputPricePerMillion: 0.375,
  batchOutputPricePerMillion: 1.875,
  batchAndCachingCombinable: true,
  contextWindow: 1048576,
  maxOutputTokens: 64000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: [
    "cache-read-available",
    "implicit-cache-4096-min",
    "introductory-rate-until-2026-12-31",
  ],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const gemini31FlashLite: PricingRecord = {
  modelId: "gemini-3.1-flash-lite",
  displayName: "Gemini 3.1 Flash-Lite",
  provider: "google-gemini",
  tier: "economical",
  inputPricePerMillion: 0.25,
  outputPricePerMillion: 1.5,
  cachedInputPricePerMillion: 0.025, // 90% discount
  cacheStoragePricePerMillionPerHour: 0,
  minCacheablePrefixTokens: 4096,
  batchInputPricePerMillion: 0.125,
  batchOutputPricePerMillion: 0.75,
  batchAndCachingCombinable: true,
  contextWindow: 1048576,
  maxOutputTokens: 64000,
  supportedTaskTypes: ["chat", "classification", "summarisation"],
  pricingConditions: ["cache-read-available", "implicit-cache-4096-min"],
  sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const geminiGroup: ProviderGroup = {
  provider: "google-gemini",
  name: "Google Gemini",
  flagship: gemini4Hydrogen,
  midTier: gemini38Flash,
  economical: gemini31FlashLite,
  models: [gemini4Hydrogen, gemini38Flash, gemini31FlashLite],
};

// ── 4. Mistral AI (3 active verified models) ─────────────────
const mistralLargeLatest: PricingRecord = {
  modelId: "mistral-large-latest",
  displayName: "Mistral Large 4",
  provider: "mistral",
  tier: "flagship",
  inputPricePerMillion: 0.7,
  outputPricePerMillion: 2.1,
  cachedInputPricePerMillion: 0.07, // 10% rate (64-token prefix block caching)
  minCacheablePrefixTokens: 64,
  batchInputPricePerMillion: 0.35,
  batchOutputPricePerMillion: 1.05,
  batchAndCachingCombinable: true,
  contextWindow: 1000000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://docs.mistral.ai/",
  availabilitySourceUrl: "https://docs.mistral.ai/getting-started/models/",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const mistralSmallLatest: PricingRecord = {
  modelId: "mistral-small-latest",
  displayName: "Mistral Small 4",
  provider: "mistral",
  tier: "mid-tier",
  inputPricePerMillion: 0.15,
  outputPricePerMillion: 0.6,
  batchInputPricePerMillion: 0.075,
  batchOutputPricePerMillion: 0.3,
  contextWindow: 256000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag"],
  pricingConditions: [],
  sourceUrl: "https://docs.mistral.ai/",
  availabilitySourceUrl: "https://docs.mistral.ai/getting-started/models/",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const mistralMinistral8b: PricingRecord = {
  modelId: "ministral-8b-latest",
  displayName: "Ministral 3 8B",
  provider: "mistral",
  tier: "economical",
  inputPricePerMillion: 0.15,
  outputPricePerMillion: 0.15,
  batchInputPricePerMillion: 0.075,
  batchOutputPricePerMillion: 0.075,
  contextWindow: 256000,
  supportedTaskTypes: ["chat", "classification", "summarisation"],
  pricingConditions: [],
  sourceUrl: "https://docs.mistral.ai/",
  availabilitySourceUrl: "https://docs.mistral.ai/getting-started/models/",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const mistralGroup: ProviderGroup = {
  provider: "mistral",
  name: "Mistral AI",
  flagship: mistralLargeLatest,
  midTier: mistralSmallLatest,
  economical: mistralMinistral8b,
  models: [mistralLargeLatest, mistralSmallLatest, mistralMinistral8b],
};

// ── 5. DeepSeek (2 active verified models — no fabricated 3rd) ──
const deepseekV4Pro: PricingRecord = {
  modelId: "deepseek-v4-pro",
  displayName: "DeepSeek V4 Pro",
  provider: "deepseek",
  tier: "flagship",
  inputPricePerMillion: 0.66, // Off-peak rate (Peak Mon-Fri 01:00-04:00 & 06:00-10:00 UTC is 2x: $1.32/$3.96)
  outputPricePerMillion: 1.98,
  cachedInputPricePerMillion: 0.022,
  minCacheablePrefixTokens: 1024,
  contextWindow: 1000000,
  maxOutputTokens: 384000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "peak-offpeak-2x-window"],
  sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  availabilitySourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const deepseekFlash: PricingRecord = {
  modelId: "deepseek-flash",
  displayName: "DeepSeek V4.1 Flash",
  provider: "deepseek",
  tier: "mid-tier",
  inputPricePerMillion: 0.15, // Off-peak rate (Peak is 2x: $0.30/$1.20)
  outputPricePerMillion: 0.6,
  cachedInputPricePerMillion: 0.003,
  minCacheablePrefixTokens: 1024,
  contextWindow: 1000000,
  maxOutputTokens: 384000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag"],
  pricingConditions: ["cache-read-available", "peak-offpeak-2x-window"],
  sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  availabilitySourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const deepseekGroup: ProviderGroup = {
  provider: "deepseek",
  name: "DeepSeek",
  flagship: deepseekV4Pro,
  midTier: deepseekFlash,
  models: [deepseekV4Pro, deepseekFlash],
  tierLimitationNote:
    "DeepSeek API officially exposes 2 active models (deepseek-v4-pro and deepseek-flash). No third economical record is fabricated.",
};

// ── 6. Groq (2 self-serve production open-weight models) ─────
const groqGptOss120b: PricingRecord = {
  modelId: "openai/gpt-oss-120b",
  displayName: "GPT-OSS 120B (Groq)",
  provider: "groq",
  tier: "flagship",
  inputPricePerMillion: 0.33,
  outputPricePerMillion: 0.71,
  cachedInputPricePerMillion: 0.17,
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 0.165,
  batchOutputPricePerMillion: 0.355,
  batchAndCachingCombinable: false,
  contextWindow: 131072,
  maxOutputTokens: 65536,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available", "batch-and-cache-exclusive"],
  sourceUrl: "https://groq.com/pricing",
  availabilitySourceUrl: "https://console.groq.com/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const groqGptOss20b: PricingRecord = {
  modelId: "openai/gpt-oss-20b",
  displayName: "GPT-OSS 20B (Groq)",
  provider: "groq",
  tier: "mid-tier",
  inputPricePerMillion: 0.17,
  outputPricePerMillion: 0.36,
  cachedInputPricePerMillion: 0.09,
  minCacheablePrefixTokens: 1024,
  batchInputPricePerMillion: 0.085,
  batchOutputPricePerMillion: 0.18,
  batchAndCachingCombinable: false,
  contextWindow: 131072,
  maxOutputTokens: 65536,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation"],
  pricingConditions: ["cache-read-available", "batch-and-cache-exclusive"],
  sourceUrl: "https://groq.com/pricing",
  availabilitySourceUrl: "https://console.groq.com/docs/models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const groqGroup: ProviderGroup = {
  provider: "groq",
  name: "Groq",
  flagship: groqGptOss120b,
  midTier: groqGptOss20b,
  models: [groqGptOss120b, groqGptOss20b],
  tierLimitationNote:
    "GroqCloud currently publishes 2 self-serve production text models (openai/gpt-oss-120b and openai/gpt-oss-20b); Llama production models moved to Contact Sales Enterprise pricing.",
};

// ── 7. Together AI (3 distinct serverless open-weight models) ─
const togetherQwen4Max: PricingRecord = {
  modelId: "Qwen/Qwen4-Max",
  displayName: "Qwen4 Max (Together)",
  provider: "together",
  tier: "flagship",
  inputPricePerMillion: 1.425,
  outputPricePerMillion: 4.275,
  cachedInputPricePerMillion: 0.07125,
  minCacheablePrefixTokens: 1024,
  contextWindow: 1000000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag", "agentic"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://docs.together.ai/docs/serverless-models",
  availabilitySourceUrl: "https://docs.together.ai/docs/serverless-models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const togetherDeepSeekV41Flash: PricingRecord = {
  modelId: "deepseek-ai/DeepSeek-V4.1-Flash",
  displayName: "DeepSeek V4.1 Flash (Together)",
  provider: "together",
  tier: "mid-tier",
  inputPricePerMillion: 0.3,
  outputPricePerMillion: 1.2,
  cachedInputPricePerMillion: 0.006,
  minCacheablePrefixTokens: 1024,
  contextWindow: 1000000,
  supportedTaskTypes: ["chat", "classification", "summarisation", "code-generation", "rag"],
  pricingConditions: ["cache-read-available"],
  sourceUrl: "https://docs.together.ai/docs/serverless-models",
  availabilitySourceUrl: "https://docs.together.ai/docs/serverless-models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const togetherQwen35_9B: PricingRecord = {
  modelId: "Qwen/Qwen3.5-9B",
  displayName: "Qwen3.5 9B (Together)",
  provider: "together",
  tier: "economical",
  inputPricePerMillion: 0.17,
  outputPricePerMillion: 0.25,
  contextWindow: 262144,
  supportedTaskTypes: ["chat", "classification", "summarisation"],
  pricingConditions: [],
  sourceUrl: "https://docs.together.ai/docs/serverless-models",
  availabilitySourceUrl: "https://docs.together.ai/docs/serverless-models",
  verificationDate: "2026-12-18",
  verificationStatus: "verified",
  availabilityStatus: "active",
  currency: "USD",
  pricingVersion: "2026-12-18",
};

const togetherGroup: ProviderGroup = {
  provider: "together",
  name: "Together AI",
  flagship: togetherQwen4Max,
  midTier: togetherDeepSeekV41Flash,
  economical: togetherQwen35_9B,
  models: [togetherQwen4Max, togetherDeepSeekV41Flash, togetherQwen35_9B],
};

// ── Historical / Deprecated Archive (Excluded from active recommendations & selectors) ──
const historicalModelsList: PricingRecord[] = [
  {
    modelId: "gpt-4o",
    displayName: "GPT-4o (Deprecated)",
    provider: "openai",
    tier: "flagship",
    inputPricePerMillion: 2.5,
    outputPricePerMillion: 10.0,
    cachedInputPricePerMillion: 1.25,
    batchInputPricePerMillion: 1.25,
    batchOutputPricePerMillion: 5.0,
    contextWindow: 128000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://platform.openai.com/docs/pricing",
    availabilitySourceUrl: "https://platform.openai.com/docs/deprecations",
    verificationDate: "2026-12-17",
    verificationStatus: "verified",
    availabilityStatus: "deprecated",
    currency: "USD",
    pricingVersion: "2024-05-13",
  },
  {
    modelId: "gpt-4o-mini",
    displayName: "GPT-4o Mini (Legacy Snapshot)",
    provider: "openai",
    tier: "mid-tier",
    inputPricePerMillion: 0.15,
    outputPricePerMillion: 0.6,
    cachedInputPricePerMillion: 0.075,
    batchInputPricePerMillion: 0.075,
    batchOutputPricePerMillion: 0.3,
    contextWindow: 128000,
    maxOutputTokens: 16384,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://platform.openai.com/docs/pricing",
    availabilitySourceUrl: "https://platform.openai.com/docs/deprecations",
    verificationDate: "2026-12-17",
    verificationStatus: "verified",
    availabilityStatus: "deprecated",
    currency: "USD",
    pricingVersion: "2024-05-13",
  },
  {
    modelId: "gpt-3.5-turbo",
    displayName: "GPT-3.5 Turbo (Retired)",
    provider: "openai",
    tier: "economical",
    inputPricePerMillion: 0.05,
    outputPricePerMillion: 0.15,
    contextWindow: 16385,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: [],
    sourceUrl: "https://platform.openai.com/docs/pricing",
    availabilitySourceUrl: "https://platform.openai.com/docs/deprecations",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-05-13",
  },
  {
    modelId: "claude-3-opus-20240229",
    displayName: "Claude 3 Opus (Retired)",
    provider: "anthropic",
    tier: "flagship",
    inputPricePerMillion: 15.0,
    outputPricePerMillion: 75.0,
    cachedInputPricePerMillion: 1.5,
    cachedWritePricePerMillion: 18.75,
    contextWindow: 200000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: ["cache-read-available", "cache-write-required"],
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    availabilitySourceUrl: "https://platform.claude.com/docs/en/about-claude/model-deprecations",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-02-29",
  },
  {
    modelId: "claude-3-sonnet-20240229",
    displayName: "Claude 3 Sonnet (Retired)",
    provider: "anthropic",
    tier: "mid-tier",
    inputPricePerMillion: 3.0,
    outputPricePerMillion: 15.0,
    cachedInputPricePerMillion: 0.3,
    cachedWritePricePerMillion: 3.75,
    contextWindow: 200000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: ["cache-read-available", "cache-write-required"],
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    availabilitySourceUrl: "https://platform.claude.com/docs/en/about-claude/model-deprecations",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-02-29",
  },
  {
    modelId: "claude-3-haiku-20240307",
    displayName: "Claude 3 Haiku (Retired)",
    provider: "anthropic",
    tier: "economical",
    inputPricePerMillion: 0.25,
    outputPricePerMillion: 1.25,
    cachedInputPricePerMillion: 0.025,
    cachedWritePricePerMillion: 0.3125,
    contextWindow: 200000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat"],
    pricingConditions: ["cache-read-available", "cache-write-required"],
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    availabilitySourceUrl: "https://platform.claude.com/docs/en/about-claude/model-deprecations",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-03-07",
  },
  {
    modelId: "gemini-1.5-pro",
    displayName: "Gemini 1.5 Pro (Retired)",
    provider: "google-gemini",
    tier: "flagship",
    inputPricePerMillion: 1.25,
    outputPricePerMillion: 5.0,
    cachedInputPricePerMillion: 0.3125,
    batchInputPricePerMillion: 0.625,
    batchOutputPricePerMillion: 2.5,
    contextWindow: 1048576,
    maxOutputTokens: 8192,
    supportedTaskTypes: ["chat", "code-generation", "summarisation", "classification"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/deprecations",
    verificationDate: "2026-12-17",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-03",
  },
  {
    modelId: "gemini-1.5-flash",
    displayName: "Gemini 1.5 Flash (Retired)",
    provider: "google-gemini",
    tier: "mid-tier",
    inputPricePerMillion: 0.075,
    outputPricePerMillion: 0.3,
    cachedInputPricePerMillion: 0.0375,
    batchInputPricePerMillion: 0.0375,
    batchOutputPricePerMillion: 0.15,
    contextWindow: 1048576,
    maxOutputTokens: 8192,
    supportedTaskTypes: ["chat", "code-generation", "summarisation", "classification"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/deprecations",
    verificationDate: "2026-12-17",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-03",
  },
  {
    modelId: "gemini-1.5-flash-8b",
    displayName: "Gemini 1.5 Flash-8B (Retired)",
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
    availabilitySourceUrl: "https://ai.google.dev/gemini-api/docs/deprecations",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-03",
  },
  {
    modelId: "mistral-large-2402",
    displayName: "Mistral Large 2402 (Retired)",
    provider: "mistral",
    tier: "flagship",
    inputPricePerMillion: 2.0,
    outputPricePerMillion: 6.0,
    contextWindow: 32000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: [],
    sourceUrl: "https://docs.mistral.ai/",
    availabilitySourceUrl: "https://docs.mistral.ai/",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-02-29",
  },
  {
    modelId: "mistral-medium-2311",
    displayName: "Mistral Medium 2311 (Retired)",
    provider: "mistral",
    tier: "mid-tier",
    inputPricePerMillion: 0.8,
    outputPricePerMillion: 2.4,
    contextWindow: 32000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: [],
    sourceUrl: "https://docs.mistral.ai/",
    availabilitySourceUrl: "https://docs.mistral.ai/",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-02-29",
  },
  {
    modelId: "mistral-small-2409",
    displayName: "Mistral Small 2409 (Legacy)",
    provider: "mistral",
    tier: "economical",
    inputPricePerMillion: 0.25,
    outputPricePerMillion: 0.8,
    contextWindow: 32000,
    maxOutputTokens: 4096,
    supportedTaskTypes: ["chat"],
    pricingConditions: [],
    sourceUrl: "https://docs.mistral.ai/",
    availabilitySourceUrl: "https://docs.mistral.ai/",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "deprecated",
    currency: "USD",
    pricingVersion: "2024-09-24",
  },
  {
    modelId: "deepseek-v3",
    displayName: "DeepSeek V3 (Retired)",
    provider: "deepseek",
    tier: "flagship",
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 0.9,
    cachedInputPricePerMillion: 0.15,
    contextWindow: 64000,
    supportedTaskTypes: ["chat", "code-generation", "summarisation"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    availabilitySourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-01",
  },
  {
    modelId: "deepseek-r1",
    displayName: "DeepSeek R1 Distill (Retired)",
    provider: "deepseek",
    tier: "mid-tier",
    inputPricePerMillion: 0.2,
    outputPricePerMillion: 0.6,
    cachedInputPricePerMillion: 0.1,
    contextWindow: 64000,
    supportedTaskTypes: ["chat", "code-generation"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    availabilitySourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-01",
  },
  {
    modelId: "deepseek-coder-v2",
    displayName: "DeepSeek Coder V2 (Retired)",
    provider: "deepseek",
    tier: "economical",
    inputPricePerMillion: 0.07,
    outputPricePerMillion: 0.21,
    cachedInputPricePerMillion: 0.035,
    contextWindow: 128000,
    supportedTaskTypes: ["code-generation"],
    pricingConditions: ["cache-read-available"],
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    availabilitySourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "retired",
    currency: "USD",
    pricingVersion: "2024-06-01",
  },
  {
    modelId: "mixtral-8x7b",
    displayName: "Mixtral 8x7B (Legacy Together Snapshot)",
    provider: "together",
    tier: "mid-tier",
    inputPricePerMillion: 0.24,
    outputPricePerMillion: 0.96,
    contextWindow: 32768,
    supportedTaskTypes: ["chat"],
    pricingConditions: [],
    sourceUrl: "https://docs.together.ai/",
    availabilitySourceUrl: "https://docs.together.ai/",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "deprecated",
    currency: "USD",
    pricingVersion: "2024-06-01",
  },
  {
    modelId: "llama-3.1-70b",
    displayName: "Llama 3.1 70B (Legacy Together Snapshot)",
    provider: "together",
    tier: "economical",
    inputPricePerMillion: 0.18,
    outputPricePerMillion: 0.72,
    contextWindow: 128000,
    supportedTaskTypes: ["chat"],
    pricingConditions: [],
    sourceUrl: "https://docs.together.ai/",
    availabilitySourceUrl: "https://docs.together.ai/",
    verificationDate: "2026-06-15",
    verificationStatus: "verified",
    availabilityStatus: "deprecated",
    currency: "USD",
    pricingVersion: "2024-06-01",
  },
];

const allGroups: ProviderGroup[] = [
  openaiGroup,
  anthropicGroup,
  geminiGroup,
  mistralGroup,
  deepseekGroup,
  groqGroup,
  togetherGroup,
];

function collectGroupModels(group: ProviderGroup): PricingRecord[] {
  const seen = new Set<string>();
  const list: PricingRecord[] = [];
  for (const record of group.models) {
    const key = `${record.provider}:${record.modelId}`;
    if (!seen.has(key)) {
      seen.add(key);
      list.push(record);
    }
  }
  return list;
}

export const pricingRegistry: PricingRegistry = {
  groups: allGroups,
  historicalModels: historicalModelsList,

  getGroup(provider: string) {
    return allGroups.find((g) => g.provider === provider);
  },

  getModel(modelId: string, provider?: string) {
    for (const group of allGroups) {
      if (provider && group.provider !== provider) continue;
      const found = group.models.find(
        (m) =>
          m.modelId === modelId &&
          m.availabilityStatus === "active" &&
          m.verificationStatus === "verified"
      );
      if (found) return found;
    }
    return undefined;
  },

  getActiveModels() {
    const all: PricingRecord[] = [];
    for (const group of allGroups) {
      for (const m of collectGroupModels(group)) {
        if (m.availabilityStatus === "active" && m.verificationStatus === "verified") {
          all.push(m);
        }
      }
    }
    return all;
  },

  getHistoricalModel(modelId: string, provider?: string) {
    return historicalModelsList.find(
      (m) => m.modelId === modelId && (!provider || m.provider === provider)
    );
  },

  getHistoricalModels() {
    return [...historicalModelsList];
  },

  getAllModels() {
    return this.getActiveModels();
  },
};
