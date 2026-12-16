import { GoogleGenAI } from "@google/genai";
import { buildExtractionPrompt } from "./prompts";
import {
  AI_EXTRACTION_RESPONSE_JSON_SCHEMA,
  aiExtractionResponseSchema,
} from "./extraction-schema";
import type {
  AIExtractionRequest,
  AIRequestResult,
  AIExtractionError,
  AIUsageMetadata,
} from "./types";

export interface GeminiConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
  timeoutMs?: number;
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_MAX_TOKENS = 2048;
const DEFAULT_TIMEOUT_MS = 25000;

function stripMarkdownJsonFences(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function logSanitizedDiagnostic(details: {
  stage: string;
  code: string;
  model?: string;
  finishReason?: string;
  statusCode?: number;
}): void {
  try {
    process.stderr.write(
      `${JSON.stringify({
        event: "ai_extraction_diagnostic",
        timestamp: new Date().toISOString(),
        ...details,
      })}\n`
    );
  } catch {
    // Ignore diagnostic stream errors
  }
}

function extractUsageMetadata(response: {
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
    thoughtsTokenCount?: number;
  };
}): AIUsageMetadata | undefined {
  if (!response?.usageMetadata) {
    return undefined;
  }
  const thoughtsTokens = response.usageMetadata.thoughtsTokenCount || 0;
  const promptTokens = response.usageMetadata.promptTokenCount || 0;
  const completionTokens =
    (response.usageMetadata.candidatesTokenCount || 0) + thoughtsTokens;
  const totalTokens =
    response.usageMetadata.totalTokenCount || promptTokens + completionTokens;

  return {
    promptTokens,
    completionTokens,
    totalTokens,
  };
}

export function getGeminiConfig(): GeminiConfig | null {
  const rawApiKey = process.env.GEMINI_API_KEY;
  const apiKey = rawApiKey?.trim().replace(/^['"]|['"]$/g, "");

  if (!apiKey) {
    return null;
  }

  const configuredTimeout = Number(process.env.AI_REQUEST_TIMEOUT_MS);

  return {
    apiKey,
    model:
      process.env.GEMINI_MODEL?.trim().replace(/^['"]|['"]$/g, "") ||
      DEFAULT_MODEL,
    maxTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS) || DEFAULT_MAX_TOKENS,
    timeoutMs:
      Number.isFinite(configuredTimeout) && configuredTimeout > 0
        ? configuredTimeout
        : DEFAULT_TIMEOUT_MS,
  };
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  const config = getGeminiConfig();
  if (!config) {
    return null;
  }

  if (cachedClient && cachedApiKey === config.apiKey) {
    return cachedClient;
  }

  try {
    cachedClient = new GoogleGenAI({
      apiKey: config.apiKey,
    });
    cachedApiKey = config.apiKey;

    return cachedClient;
  } catch {
    return null;
  }
}

export async function extractWorkloads(
  request: AIExtractionRequest
): Promise<AIRequestResult | AIExtractionError> {
  const config = getGeminiConfig();

  if (!config || !config.apiKey) {
    logSanitizedDiagnostic({ stage: "config", code: "missing_credentials" });
    return {
      code: "missing_credentials",
      message: "Gemini API credentials not configured. Please contact support.",
      retryable: false,
      billingUncertain: false,
    };
  }

  const client = getGeminiClient();
  if (!client) {
    logSanitizedDiagnostic({ stage: "client_init", code: "missing_credentials" });
    return {
      code: "missing_credentials",
      message: "Gemini API credentials not configured. Please contact support.",
      retryable: false,
      billingUncertain: false,
    };
  }

  const inputLength = request.description.length;
  if (inputLength === 0) {
    return {
      code: "empty_extraction",
      message: "Please provide a workload description to extract.",
      retryable: false,
      billingUncertain: false,
    };
  }

  const maxInputChars = Number(process.env.AI_MAX_INPUT_CHARS) || 4000;
  if (inputLength > maxInputChars) {
    return {
      code: "validation_error",
      message: "Description exceeds maximum length. Please use a shorter description.",
      retryable: false,
      billingUncertain: false,
    };
  }

  const modelName = config.model || DEFAULT_MODEL;
  const prompt = buildExtractionPrompt(request.description);
  let timeoutId: NodeJS.Timeout | null = null;

  try {
    const timeoutPromise: Promise<never> = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Request timeout"));
      }, config.timeoutMs || DEFAULT_TIMEOUT_MS);
    });

    const generationPromise = (async (): Promise<
      AIRequestResult | AIExtractionError
    > => {
      const response = await client.models.generateContent({
        model: modelName,
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        config: {
          maxOutputTokens: config.maxTokens || DEFAULT_MAX_TOKENS,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseJsonSchema: AI_EXTRACTION_RESPONSE_JSON_SCHEMA,
        },
      });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      const usage = extractUsageMetadata(response);
      const finishReason = response.candidates?.[0]?.finishReason
        ? String(response.candidates[0].finishReason)
        : undefined;

      if (finishReason === "MAX_TOKENS") {
        logSanitizedDiagnostic({
          stage: "gemini_finish",
          code: "invalid_response",
          model: modelName,
          finishReason,
        });
        return {
          code: "invalid_response",
          message:
            "The AI extraction output was truncated. Please shorten your description or split it into fewer workloads.",
          retryable: true,
          ...(usage ? { usage } : {}),
          billingUncertain: usage === undefined,
        };
      }

      if (
        finishReason === "SAFETY" ||
        finishReason === "RECITATION" ||
        finishReason === "BLOCKLIST" ||
        finishReason === "PROHIBITED_CONTENT"
      ) {
        logSanitizedDiagnostic({
          stage: "gemini_finish",
          code: "validation_error",
          model: modelName,
          finishReason,
        });
        return {
          code: "validation_error",
          message:
            "The AI response was blocked by safety filters. Please rephrase your workload description.",
          retryable: false,
          ...(usage ? { usage } : {}),
          billingUncertain: usage === undefined,
        };
      }

      if (!response || !response.text) {
        logSanitizedDiagnostic({
          stage: "gemini_response",
          code: "invalid_response",
          model: modelName,
          finishReason,
        });
        return {
          code: "invalid_response",
          message: "No response received from the AI service.",
          retryable: true,
          ...(usage ? { usage } : {}),
          billingUncertain: usage === undefined,
        };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(stripMarkdownJsonFences(response.text));
      } catch {
        logSanitizedDiagnostic({
          stage: "json_parse",
          code: "invalid_response",
          model: modelName,
          finishReason,
        });
        return {
          code: "invalid_response",
          message: "The AI response was not in the expected format. Please try again.",
          retryable: true,
          ...(usage ? { usage } : {}),
          billingUncertain: usage === undefined,
        };
      }

      const validationResult = aiExtractionResponseSchema.safeParse(parsed);
      if (!validationResult.success) {
        logSanitizedDiagnostic({
          stage: "schema_validation",
          code: "validation_error",
          model: modelName,
          finishReason,
        });
        return {
          code: "validation_error",
          message: "The extracted data did not match the expected format. Please try again.",
          retryable: true,
          ...(usage ? { usage } : {}),
          billingUncertain: usage === undefined,
        };
      }

      return {
        success: true,
        data: validationResult.data,
        usage,
      };
    })();

    return await Promise.race([generationPromise, timeoutPromise]);
  } catch (error) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    const statusCode =
      typeof (error as { status?: unknown })?.status === "number"
        ? (error as { status: number }).status
        : undefined;
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const lower = errorMessage.toLowerCase();

    if (lower.includes("timeout") || lower.includes("timed out")) {
      logSanitizedDiagnostic({
        stage: "gemini_timeout",
        code: "timeout",
        model: modelName,
        statusCode,
      });
      return {
        code: "timeout",
        message: "The extraction request timed out. Please try again with a shorter description.",
        retryable: true,
        billingUncertain: true,
      };
    }

    if (
      statusCode === 401 ||
      statusCode === 403 ||
      lower.includes("api key") ||
      lower.includes("unauthorized")
    ) {
      logSanitizedDiagnostic({
        stage: "gemini_auth",
        code: "missing_credentials",
        model: modelName,
        statusCode,
      });
      return {
        code: "missing_credentials",
        message: "AI provider authentication failed. Please use manual entry or check server configuration.",
        retryable: false,
        billingUncertain: false,
      };
    }

    if (
      statusCode === 404 ||
      lower.includes("not found") ||
      lower.includes("not supported")
    ) {
      logSanitizedDiagnostic({
        stage: "gemini_model",
        code: "provider_error",
        model: modelName,
        statusCode,
      });
      return {
        code: "provider_error",
        message: "Configured Gemini model is unavailable for this operation. Please try manual entry.",
        retryable: false,
        billingUncertain: false,
      };
    }

    if (
      statusCode === 429 ||
      lower.includes("quota") ||
      lower.includes("rate limit")
    ) {
      logSanitizedDiagnostic({
        stage: "gemini_quota",
        code: "provider_error",
        model: modelName,
        statusCode,
      });
      return {
        code: "provider_error",
        message: "The AI service is temporarily rate-limited. Please try again shortly.",
        retryable: true,
        billingUncertain: false,
      };
    }

    if (
      statusCode === 400 ||
      lower.includes("invalid_argument") ||
      lower.includes("invalid argument")
    ) {
      logSanitizedDiagnostic({
        stage: "gemini_bad_request",
        code: "provider_error",
        model: modelName,
        statusCode,
      });
      return {
        code: "provider_error",
        message: "The AI extraction request could not be processed. Please try again or use manual entry.",
        retryable: false,
        billingUncertain: false,
      };
    }

    logSanitizedDiagnostic({
      stage: "gemini_upstream",
      code: "provider_error",
      model: modelName,
      statusCode,
    });
    return {
      code: "provider_error",
      message: "An error occurred during extraction. Please try again later.",
      retryable: true,
      billingUncertain: true,
    };
  }
}

export async function extractWorkloadsWithRetry(
  request: AIExtractionRequest,
  maxRetries = 1
): Promise<AIRequestResult | AIExtractionError> {
  let lastError: AIRequestResult | AIExtractionError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const result = await extractWorkloads(request);

    if ("success" in result && result.success) {
      return result;
    }

    lastError = result;

    if ("retryable" in result && !result.retryable) {
      break;
    }

    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }

  return (
    lastError ?? {
      code: "unknown",
      message: "Unknown extraction error",
      retryable: false,
      billingUncertain: true,
    }
  );
}
