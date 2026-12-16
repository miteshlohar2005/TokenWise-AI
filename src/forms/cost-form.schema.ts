import { z } from "zod";

const maxSafeInteger = Number.MAX_SAFE_INTEGER;

// Default models per provider (for UI pre-selection)
export const defaultModels: Record<string, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-3-haiku-20240307",
  "google-gemini": "gemini-1.5-flash",
  mistral: "mistral-large-2402",
  deepseek: "deepseek-coder-v2",
  groq: "llama-3.1-8b-instant",
  together: "mixtral-8x7b",
};

// Provider model options (evidence-backed)
export const providerModels: Record<string, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"],
  anthropic: ["claude-3-opus-20240229", "claude-3-sonnet-20240229", "claude-3-haiku-20240307"],
  "google-gemini": ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-1.0-pro"],
  mistral: ["mistral-large-2402", "mistral-medium-2311", "mistral-small-2311"],
  deepseek: ["deepseek-coder-v2", "deepseek-v3", "deepseek-r1"],
  groq: ["llama-3.1-8b-instant", "llama-3.1-70b-versatile", "mixtral-8x7b-32768"],
  together: ["mixtral-8x7b", "llama-3.1-70b", "gemini-1.5-pro"],
};

// Shared model registry — used by schema validation and UI
export const modelRegistry: Record<string, string[]> = providerModels;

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

// Type-safe cross-validation: model must be valid for the selected provider
export const costFormSchemaWithValidation = costFormSchema.refine(
  (data) => {
    const models = modelRegistry[data.provider];
    if (!models) return true;
    return models.includes(data.model);
  },
  {
    message: "Model is not valid for the selected provider",
    path: ["model"],
  }
);

export type CostFormSchema = z.infer<typeof costFormSchema>;
export type CostFormSchemaWithValidation = z.infer<typeof costFormSchemaWithValidation>;