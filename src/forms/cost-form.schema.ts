import { z } from "zod";
import { pricingRegistry } from "../lib/pricing/registry";

const maxSafeInteger = Number.MAX_SAFE_INTEGER;

// Canonical provider-to-model map derived directly from the verified pricing registry
function buildProviderModelsFromRegistry(): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const group of pricingRegistry.groups) {
    const uniqueModelIds = group.models
      .filter((record) => record.availabilityStatus === "active" && record.verificationStatus === "verified")
      .map((record) => record.modelId)
      .filter((modelId, index, list) => list.indexOf(modelId) === index);
    result[group.provider] = uniqueModelIds;
  }
  return result;
}

// Provider model options synchronized with pricingRegistry (active verified models only)
export const providerModels: Record<string, string[]> =
  buildProviderModelsFromRegistry();

// Default models per provider (for UI pre-selection, guaranteed present in providerModels)
export const defaultModels: Record<string, string> = {
  openai: "gpt-6.2-sol",
  anthropic: "claude-sonnet-5-5",
  "google-gemini": "gemini-3.8-flash",
  mistral: "mistral-small-latest",
  deepseek: "deepseek-flash",
  groq: "openai/gpt-oss-20b",
  together: "deepseek-ai/DeepSeek-V4.1-Flash",
};

// Shared model registry — used by schema validation and UI
export const modelRegistry: Record<string, string[]> = providerModels;

export function isModelSupportedForProvider(
  provider: string,
  model: string
): boolean {
  const models = modelRegistry[provider];
  if (!models || models.length === 0) return false;
  const pricing = pricingRegistry.getModel(model, provider);
  return (
    models.includes(model) &&
    pricing !== undefined &&
    pricing.provider === provider &&
    pricing.availabilityStatus === "active" &&
    pricing.verificationStatus === "verified"
  );
}

export const costFormSchema = z.object({
  provider: z.enum([
    "openai",
    "anthropic",
    "google-gemini",
    "mistral",
    "deepseek",
    "groq",
    "together",
  ]),
  model: z
    .string()
    .nonempty("Model name is required")
    .trim(),
  monthlyRequests: z
    .number()
    .int()
    .positive("Monthly requests must be a positive number")
    .max(maxSafeInteger, "Monthly requests must not exceed safe integer limit"),
  averageInputTokens: z
    .number()
    .int()
    .nonnegative("Input tokens must be non-negative")
    .max(maxSafeInteger, "Input tokens must not exceed safe integer limit"),
  averageOutputTokens: z
    .number()
    .int()
    .nonnegative("Output tokens must be non-negative")
    .max(maxSafeInteger, "Output tokens must not exceed safe integer limit"),
  taskType: z.enum(["chat", "classification", "summarisation", "code-generation", "rag", "agentic"]),
  qualityRequirement: z.enum(["frontier", "good-enough", "cheapest"]),
  repeatedInputPrefix: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .default(0)
    .describe(
      "Percentage of input tokens belonging to reusable system prompts or shared context. Not automatically equivalent to a guaranteed cache-hit rate."
    ),
  batchEligibleRequests: z
    .number()
    .int()
    .min(0)
    .max(100)
    .optional()
    .default(0)
    .describe(
      "Percentage of requests that can wait up to 24 hours for batch processing."
    ),
});

// Type-safe cross-validation: model must be supported for the selected provider in pricingRegistry
export const costFormSchemaWithValidation = costFormSchema.refine(
  (data) => isModelSupportedForProvider(data.provider, data.model),
  {
    message: "Selected model is not supported for the chosen provider. Please choose a supported model.",
    path: ["model"],
  }
);

export type CostFormSchema = z.infer<typeof costFormSchema>;
export type CostFormSchemaWithValidation = z.infer<typeof costFormSchemaWithValidation>;
