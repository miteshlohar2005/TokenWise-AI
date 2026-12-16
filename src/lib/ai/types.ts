import type { CostFormSchema } from "../../forms/cost-form.schema";

export type ExtractionStatus = "provided" | "inferred" | "missing";

export interface FieldExtractionMetadata {
  status: ExtractionStatus;
  explanation?: string;
}

export interface ExtractedWorkloadField {
  provider: string;
  providerStatus: FieldExtractionMetadata;
  model: string | null;
  modelStatus: FieldExtractionMetadata;
  monthlyRequests: number | null;
  monthlyRequestsStatus: FieldExtractionMetadata;
  averageInputTokens: number | null;
  averageInputTokensStatus: FieldExtractionMetadata;
  averageOutputTokens: number | null;
  averageOutputTokensStatus: FieldExtractionMetadata;
  taskType: CostFormSchema["taskType"] | null;
  taskTypeStatus: FieldExtractionMetadata;
  qualityRequirement: CostFormSchema["qualityRequirement"] | null;
  qualityRequirementStatus: FieldExtractionMetadata;
  repeatedInputPrefix: number | null;
  repeatedInputPrefixStatus: FieldExtractionMetadata;
  batchEligibleRequests: number | null;
  batchEligibleRequestsStatus: FieldExtractionMetadata;
}

export interface AIExtractionResult {
  workloads: ExtractedWorkloadField[];
}

export interface AIExtractionRequest {
  description: string;
}

export interface AIExtractionResponse {
  workloads: ExtractedWorkloadField[];
}

export interface AIUsageMetadata {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AIExtractionError {
  code: "validation_error" | "rate_limited" | "budget_exceeded" | "timeout" | "provider_error" | "invalid_response" | "missing_credentials" | "redis_unavailable" | "empty_extraction" | "unknown";
  message: string;
  retryable: boolean;
  usage?: AIUsageMetadata;
  billingUncertain?: boolean;
}

export interface AIRequestResult {
  success: true;
  data: AIExtractionResult;
  usage?: AIUsageMetadata;
}

export function isAIRequestResult(
  result: AIRequestResult | AIExtractionError
): result is AIRequestResult {
  return "success" in result && result.success === true;
}

export const MAX_AI_INPUT_CHARS = 4000;
export const MAX_AI_OUTPUT_TOKENS = 2048;
export const AI_REQUEST_TIMEOUT_MS = 15000;
export const AI_RATE_LIMIT_REQUESTS = 5;
export const AI_RATE_LIMIT_WINDOW_SECONDS = 60;
export const AI_DAILY_BUDGET_USD = 5;
export const MAX_WORKLOADS_PER_EXTRACTION = 10;