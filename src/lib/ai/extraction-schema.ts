import { z } from "zod";
import type { CostFormSchema } from "../../forms/cost-form.schema";
import { pricingRegistry } from "../pricing/registry";

const extractionStatusEnum = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
  z.enum(["provided", "inferred", "missing"])
);

const fieldMetadataSchema = z.object({
  status: extractionStatusEnum,
  explanation: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
});

const VALID_TASK_TYPES = new Set([
  "chat",
  "classification",
  "summarisation",
  "code-generation",
  "rag",
  "agentic",
]);

const VALID_QUALITY_REQUIREMENTS = new Set([
  "frontier",
  "good-enough",
  "cheapest",
]);

function normalizeProvider(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const lower = value.trim().toLowerCase();
  if (lower === "google" || lower === "gemini" || lower === "google gemini") {
    return "google-gemini";
  }
  if (lower === "together ai" || lower === "together-ai") {
    return "together";
  }
  if (lower === "mistral ai") {
    return "mistral";
  }
  return lower;
}

function normalizeModelIdentifier(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (
    trimmed === "" ||
    trimmed.toUpperCase() === "UNKNOWN" ||
    trimmed.toUpperCase() === "MISSING" ||
    trimmed.toLowerCase() === "null"
  ) {
    return null;
  }

  const lower = trimmed.toLowerCase();
  for (const record of pricingRegistry.getActiveModels()) {
    if (
      record.modelId.toLowerCase() === lower ||
      record.displayName.toLowerCase() === lower
    ) {
      return record.modelId;
    }
  }

  // Preserve unrecognized/unsupported model text for explicit user review
  return trimmed;
}

function normalizeTaskType(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  if (lower === "summarization" || lower === "summary") return "summarisation";
  if (lower === "code generation" || lower === "code" || lower === "coding") {
    return "code-generation";
  }
  if (lower === "classification / extraction" || lower === "extraction") {
    return "classification";
  }
  if (lower === "rag / q&a" || lower === "q&a") {
    return "rag";
  }
  if (lower === "agentic / multi-step" || lower === "multi-step") {
    return "agentic";
  }
  return VALID_TASK_TYPES.has(lower) ? lower : null;
}

function normalizeQualityRequirement(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const lower = value.trim().toLowerCase();
  if (
    lower === "good enough" ||
    lower === "good enough is fine" ||
    lower === "balanced"
  ) {
    return "good-enough";
  }
  if (lower === "must stay frontier" || lower === "highest") {
    return "frontier";
  }
  if (
    lower === "cheapest that works" ||
    lower === "lowest" ||
    lower === "economical"
  ) {
    return "cheapest";
  }
  return VALID_QUALITY_REQUIREMENTS.has(lower) ? lower : null;
}

function normalizeOptionalInteger(
  value: unknown,
  min: number,
  max?: number
): number | null {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    value === "MISSING"
  ) {
    return null;
  }
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return null;
  const rounded = Math.round(num);
  if (rounded < min) return null;
  if (max !== undefined && rounded > max) return null;
  return rounded;
}

const extractedWorkloadSchema = z.object({
  provider: z.preprocess(
    normalizeProvider,
    z.string().min(1, "Provider name is required")
  ),
  providerStatus: fieldMetadataSchema,
  model: z.preprocess(normalizeModelIdentifier, z.string().nullable()),
  modelStatus: fieldMetadataSchema,
  monthlyRequests: z.preprocess(
    (value) => normalizeOptionalInteger(value, 1),
    z.number().int().positive().nullable()
  ),
  monthlyRequestsStatus: fieldMetadataSchema,
  averageInputTokens: z.preprocess(
    (value) => normalizeOptionalInteger(value, 0),
    z.number().int().nonnegative().nullable()
  ),
  averageInputTokensStatus: fieldMetadataSchema,
  averageOutputTokens: z.preprocess(
    (value) => normalizeOptionalInteger(value, 0),
    z.number().int().nonnegative().nullable()
  ),
  averageOutputTokensStatus: fieldMetadataSchema,
  taskType: z.preprocess(
    normalizeTaskType,
    z
      .enum([
        "chat",
        "classification",
        "summarisation",
        "code-generation",
        "rag",
        "agentic",
      ])
      .nullable()
  ),
  taskTypeStatus: fieldMetadataSchema,
  qualityRequirement: z.preprocess(
    normalizeQualityRequirement,
    z.enum(["frontier", "good-enough", "cheapest"]).nullable()
  ),
  qualityRequirementStatus: fieldMetadataSchema,
  repeatedInputPrefix: z.preprocess(
    (value) => normalizeOptionalInteger(value, 0, 100),
    z.number().int().min(0).max(100).nullable()
  ),
  repeatedInputPrefixStatus: fieldMetadataSchema,
  batchEligibleRequests: z.preprocess(
    (value) => normalizeOptionalInteger(value, 0, 100),
    z.number().int().min(0).max(100).nullable()
  ),
  batchEligibleRequestsStatus: fieldMetadataSchema,
});

export const aiExtractionResponseSchema = z.object({
  workloads: z.array(extractedWorkloadSchema).min(1).max(10),
});

export type AIExtractionResponseSchema = z.infer<
  typeof aiExtractionResponseSchema
>;

// Canonical JSON Schema passed to Gemini responseJsonSchema (using supported JSON Schema subset)
const statusMetaJsonSchema = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["provided", "inferred", "missing"] },
    explanation: { type: ["string", "null"] },
  },
  required: ["status"],
};

const nullableIntegerJsonSchema = {
  type: ["integer", "null"],
};

export const AI_EXTRACTION_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    workloads: {
      type: "array",
      items: {
        type: "object",
        properties: {
          provider: { type: "string" },
          providerStatus: statusMetaJsonSchema,
          model: { type: ["string", "null"] },
          modelStatus: statusMetaJsonSchema,
          monthlyRequests: nullableIntegerJsonSchema,
          monthlyRequestsStatus: statusMetaJsonSchema,
          averageInputTokens: nullableIntegerJsonSchema,
          averageInputTokensStatus: statusMetaJsonSchema,
          averageOutputTokens: nullableIntegerJsonSchema,
          averageOutputTokensStatus: statusMetaJsonSchema,
          taskType: {
            anyOf: [
              {
                type: "string",
                enum: [
                  "chat",
                  "classification",
                  "summarisation",
                  "code-generation",
                  "rag",
                  "agentic",
                ],
              },
              { type: "null" },
            ],
          },
          taskTypeStatus: statusMetaJsonSchema,
          qualityRequirement: {
            anyOf: [
              { type: "string", enum: ["frontier", "good-enough", "cheapest"] },
              { type: "null" },
            ],
          },
          qualityRequirementStatus: statusMetaJsonSchema,
          repeatedInputPrefix: nullableIntegerJsonSchema,
          repeatedInputPrefixStatus: statusMetaJsonSchema,
          batchEligibleRequests: nullableIntegerJsonSchema,
          batchEligibleRequestsStatus: statusMetaJsonSchema,
        },
        required: [
          "provider",
          "providerStatus",
          "model",
          "modelStatus",
          "monthlyRequests",
          "monthlyRequestsStatus",
          "averageInputTokens",
          "averageInputTokensStatus",
          "averageOutputTokens",
          "averageOutputTokensStatus",
          "taskType",
          "taskTypeStatus",
          "qualityRequirement",
          "qualityRequirementStatus",
          "repeatedInputPrefix",
          "repeatedInputPrefixStatus",
          "batchEligibleRequests",
          "batchEligibleRequestsStatus",
        ],
      },
    },
  },
  required: ["workloads"],
};

export interface ExtractedWorkloadFromAI {
  provider: string;
  model?: string;
  monthlyRequests?: number;
  averageInputTokens?: number;
  averageOutputTokens?: number;
  taskType?:
    | "chat"
    | "classification"
    | "summarisation"
    | "code-generation"
    | "rag"
    | "agentic";
  qualityRequirement?: "frontier" | "good-enough" | "cheapest";
  repeatedInputPrefix?: number;
  batchEligibleRequests?: number;
}

export interface ExtractionResult {
  provider: string;
  providerStatus: "provided" | "inferred" | "missing";
  model: string | null;
  modelStatus: "provided" | "inferred" | "missing";
  monthlyRequests: number | null;
  monthlyRequestsStatus: "provided" | "inferred" | "missing";
  averageInputTokens: number | null;
  averageInputTokensStatus: "provided" | "inferred" | "missing";
  averageOutputTokens: number | null;
  averageOutputTokensStatus: "provided" | "inferred" | "missing";
  taskType:
    | "chat"
    | "classification"
    | "summarisation"
    | "code-generation"
    | "rag"
    | "agentic"
    | null;
  taskTypeStatus: "provided" | "inferred" | "missing";
  qualityRequirement: "frontier" | "good-enough" | "cheapest" | null;
  qualityRequirementStatus: "provided" | "inferred" | "missing";
  repeatedInputPrefix: number | null;
  repeatedInputPrefixStatus: "provided" | "inferred" | "missing";
  batchEligibleRequests: number | null;
  batchEligibleRequestsStatus: "provided" | "inferred" | "missing";
}

export function convertExtractedToCostFormSchema(
  extracted: ExtractionResult
): Partial<CostFormSchema> & { provider: string; model: string } {
  const result: Partial<CostFormSchema> & { provider: string; model: string } = {
    provider: extracted.provider as CostFormSchema["provider"],
    model: extracted.model ?? "",
  };

  if (extracted.monthlyRequests !== null) {
    result.monthlyRequests = extracted.monthlyRequests;
  }

  if (extracted.averageInputTokens !== null) {
    result.averageInputTokens = extracted.averageInputTokens;
  }

  if (extracted.averageOutputTokens !== null) {
    result.averageOutputTokens = extracted.averageOutputTokens;
  }

  if (extracted.taskType !== null) {
    result.taskType = extracted.taskType;
  }

  if (extracted.qualityRequirement !== null) {
    result.qualityRequirement = extracted.qualityRequirement;
  }

  if (extracted.repeatedInputPrefix !== null) {
    result.repeatedInputPrefix = extracted.repeatedInputPrefix;
  }

  if (extracted.batchEligibleRequests !== null) {
    result.batchEligibleRequests = extracted.batchEligibleRequests;
  }

  return result;
}
