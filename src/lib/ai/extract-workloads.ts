import { z } from "zod";
import { checkRateLimit } from "../security/rate-limit";
import { checkAndReserveBudget, reconcileBudget } from "../security/ai-budget";
import { extractWorkloads as extractFromGemini } from "./gemini";
import { getClientIP } from "../security/client-ip";
import type { AIRequestResult, AIExtractionError } from "./types";

export const aiExtractionBodySchema = z.object({
  description: z
    .string()
    .min(1, "Description is required")
    .max(4000, "Description exceeds maximum length"),
});

export interface ExtractWorkloadsResult {
  success: true;
  data: {
    workloads: AIRequestResult["data"]["workloads"];
    usage?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
    };
  };
}

export interface ExtractWorkloadsErrorResponse {
  success: false;
  error: AIExtractionError;
}

export type ExtractWorkloadsAPIResponse =
  | ExtractWorkloadsResult
  | ExtractWorkloadsErrorResponse;

export interface ExtractWorkloadsOptions {
  skipRateLimit?: boolean;
  maxRetries?: number;
  retryDelayMs?: number;
}

export async function extractWorkloadsAPI(
  description: string,
  options: ExtractWorkloadsOptions = {}
): Promise<ExtractWorkloadsAPIResponse> {
  if (!options.skipRateLimit) {
    const ipResult = await getClientIP();
    const rateLimitResult = await checkRateLimit(ipResult.ipHash);
    if (!rateLimitResult.allowed) {
      if (rateLimitResult.unavailable) {
        return {
          success: false,
          error: {
            code: "redis_unavailable",
            message:
              "AI extraction service is temporarily unavailable. Please try manual entry instead.",
            retryable: true,
          },
        };
      }

      return {
        success: false,
        error: {
          code: "rate_limited",
          message: "Too many extraction requests. Please wait before trying again.",
          retryable: true,
        },
      };
    }
  }

  const maxRetries = options.maxRetries ?? 1;
  const retryDelayMs = options.retryDelayMs ?? 1000;
  let lastError: AIExtractionError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    // Reserve budget independently for each upstream attempt (including retries)
    const budgetResult = await checkAndReserveBudget();
    if (!budgetResult.allowed) {
      if (budgetResult.unavailable) {
        return {
          success: false,
          error: {
            code: "redis_unavailable",
            message:
              "AI extraction service is temporarily unavailable. Please try manual entry instead.",
            retryable: true,
          },
        };
      }

      return {
        success: false,
        error: {
          code: "budget_exceeded",
          message:
            budgetResult.message ||
            "Daily AI budget exceeded. Please try again tomorrow.",
          retryable: false,
        },
      };
    }

    const extractionResult = await extractFromGemini({ description });

    if ("success" in extractionResult && extractionResult.success) {
      if (budgetResult.reservedId && extractionResult.usage) {
        await reconcileBudget(
          budgetResult.reservedId,
          extractionResult.usage.promptTokens,
          extractionResult.usage.completionTokens
        );
      }
      // If usage is absent despite success, retain reservation conservatively

      return {
        success: true,
        data: {
          workloads: extractionResult.data.workloads,
          ...(extractionResult.usage && {
            usage: {
              promptTokens: extractionResult.usage.promptTokens,
              completionTokens: extractionResult.usage.completionTokens,
              totalTokens: extractionResult.usage.totalTokens,
            },
          }),
        },
      };
    }

    const attemptError = extractionResult as AIExtractionError;
    lastError = attemptError;

    if (budgetResult.reservedId) {
      if (attemptError.usage) {
        // Reconcile actual tokens when Gemini returned usage metadata (e.g., MAX_TOKENS / SAFETY)
        await reconcileBudget(
          budgetResult.reservedId,
          attemptError.usage.promptTokens,
          attemptError.usage.completionTokens
        );
      } else if (attemptError.billingUncertain === false) {
        // Only release reservation when billing is guaranteed zero (pre-dispatch or 4xx rejection)
        await reconcileBudget(budgetResult.reservedId, 0, 0);
      }
      // When billingUncertain is true/omitted (e.g., timeout, 5xx), keep reservation locked
    }

    if (!attemptError.retryable || attempt >= maxRetries) {
      break;
    }

    if (retryDelayMs > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelayMs * (attempt + 1))
      );
    }
  }

  return {
    success: false,
    error: lastError ?? {
      code: "unknown",
      message: "Unknown extraction error",
      retryable: false,
    },
  };
}

export function isExtractionSuccess(
  result: ExtractWorkloadsAPIResponse
): result is ExtractWorkloadsResult {
  return "success" in result && result.success === true;
}
