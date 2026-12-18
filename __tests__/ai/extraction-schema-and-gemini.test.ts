import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AI_EXTRACTION_RESPONSE_JSON_SCHEMA,
  aiExtractionResponseSchema,
} from "../../src/lib/ai/extraction-schema";

const generateContentMock = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

describe("AI extraction schema normalization and Gemini JSON schema contract", () => {
  it("normalizes active model display aliases, casing, and field labels to canonical registry IDs", () => {
    const parsed = aiExtractionResponseSchema.safeParse({
      workloads: [
        {
          provider: "OpenAI",
          providerStatus: { status: "PROVIDED", explanation: "Explicitly stated" },
          model: "GPT-6.2 Sol",
          modelStatus: { status: "Provided", explanation: null },
          monthlyRequests: 250000,
          monthlyRequestsStatus: { status: "provided" },
          averageInputTokens: 1500,
          averageInputTokensStatus: { status: "provided" },
          averageOutputTokens: 400,
          averageOutputTokensStatus: { status: "provided" },
          taskType: "Code generation",
          taskTypeStatus: { status: "INFERRED", explanation: "From task description" },
          qualityRequirement: "Good enough",
          qualityRequirementStatus: { status: "provided" },
          repeatedInputPrefix: 40,
          repeatedInputPrefixStatus: { status: "provided" },
          batchEligibleRequests: 30,
          batchEligibleRequestsStatus: { status: "provided" },
        },
      ],
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const workload = parsed.data.workloads[0];
    expect(workload.provider).toBe("openai");
    expect(workload.model).toBe("gpt-6.2-sol");
    expect(workload.taskType).toBe("code-generation");
    expect(workload.qualityRequirement).toBe("good-enough");
    expect(workload.providerStatus.status).toBe("provided");
    expect(workload.taskTypeStatus.status).toBe("inferred");
    expect(workload.modelStatus.explanation).toBeUndefined();
  });

  it("preserves unsupported models without silent substitution and retains nullable missing fields", () => {
    const parsed = aiExtractionResponseSchema.safeParse({
      workloads: [
        {
          provider: "Google Gemini",
          providerStatus: { status: "provided" },
          model: "gemini-1.0-pro",
          modelStatus: {
            status: "missing",
            explanation: "Model gemini-1.0-pro is not supported",
          },
          monthlyRequests: null,
          monthlyRequestsStatus: { status: "missing" },
          averageInputTokens: null,
          averageInputTokensStatus: { status: "missing" },
          averageOutputTokens: null,
          averageOutputTokensStatus: { status: "missing" },
          taskType: "chat",
          taskTypeStatus: { status: "provided" },
          qualityRequirement: null,
          qualityRequirementStatus: { status: "missing" },
          repeatedInputPrefix: null,
          repeatedInputPrefixStatus: { status: "missing" },
          batchEligibleRequests: null,
          batchEligibleRequestsStatus: { status: "missing" },
        },
      ],
    });

    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    const workload = parsed.data.workloads[0];
    expect(workload.provider).toBe("google-gemini");
    expect(workload.model).toBe("gemini-1.0-pro");
    expect(workload.modelStatus.status).toBe("missing");
    expect(workload.monthlyRequests).toBeNull();
    expect(workload.qualityRequirement).toBeNull();
  });

  it("omits minimum/maximum/minItems/maxItems/nullable keys that cause Gemini 400 too-many-states errors", () => {
    const serialized = JSON.stringify(AI_EXTRACTION_RESPONSE_JSON_SCHEMA);

    expect(serialized).not.toContain('"minimum"');
    expect(serialized).not.toContain('"maximum"');
    expect(serialized).not.toContain('"minItems"');
    expect(serialized).not.toContain('"maxItems"');
    expect(serialized).not.toContain('"nullable"');
  });
});

describe("extractWorkloads finish reason and upstream error handling", () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.GEMINI_API_KEY = "test-gemini-key";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
  });

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  });

  it("returns retryable invalid_response when Gemini stops with MAX_TOKENS", async () => {
    generateContentMock.mockResolvedValueOnce({
      candidates: [{ finishReason: "MAX_TOKENS" }],
      text: '{"workloads":[',
    });

    const { extractWorkloads } = await import("../../src/lib/ai/gemini");
    const result = await extractWorkloads({
      description: "We use OpenAI GPT-4o Mini for chat.",
    });

    expect(result).toEqual({
      code: "invalid_response",
      message:
        "The AI extraction output was truncated. Please shorten your description or split it into fewer workloads.",
      retryable: true,
      billingUncertain: true,
    });
  });

  it("returns non-retryable validation_error when Gemini blocks output for SAFETY", async () => {
    generateContentMock.mockResolvedValueOnce({
      candidates: [{ finishReason: "SAFETY" }],
      text: "",
    });

    const { extractWorkloads } = await import("../../src/lib/ai/gemini");
    const result = await extractWorkloads({
      description: "We use OpenAI GPT-4o Mini for chat.",
    });

    expect(result).toEqual({
      code: "validation_error",
      message:
        "The AI response was blocked by safety filters. Please rephrase your workload description.",
      retryable: false,
      billingUncertain: true,
    });
  });

  it("returns non-retryable provider_error when Gemini throws a 400 INVALID_ARGUMENT error", async () => {
    const badRequestError = Object.assign(new Error("INVALID_ARGUMENT: schema constraint error"), {
      status: 400,
    });
    generateContentMock.mockRejectedValueOnce(badRequestError);

    const { extractWorkloads } = await import("../../src/lib/ai/gemini");
    const result = await extractWorkloads({
      description: "We use OpenAI GPT-4o Mini for chat.",
    });

    expect(result).toEqual({
      code: "provider_error",
      message:
        "The AI extraction request could not be processed. Please try again or use manual entry.",
      retryable: false,
      billingUncertain: false,
    });
  });

  it("accounts for thoughtsTokenCount in usage metadata on completion", async () => {
    generateContentMock.mockResolvedValueOnce({
      candidates: [{ finishReason: "STOP" }],
      text: JSON.stringify({
        workloads: [
          {
            provider: "openai",
            providerStatus: { status: "provided" },
            model: "gpt-4o-mini",
            modelStatus: { status: "provided" },
            monthlyRequests: 1000,
            monthlyRequestsStatus: { status: "provided" },
            averageInputTokens: 500,
            averageInputTokensStatus: { status: "provided" },
            averageOutputTokens: 100,
            averageOutputTokensStatus: { status: "provided" },
            taskType: "chat",
            taskTypeStatus: { status: "provided" },
            qualityRequirement: "good-enough",
            qualityRequirementStatus: { status: "provided" },
            repeatedInputPrefix: 0,
            repeatedInputPrefixStatus: { status: "missing" },
            batchEligibleRequests: 0,
            batchEligibleRequestsStatus: { status: "missing" },
          },
        ],
      }),
      usageMetadata: {
        promptTokenCount: 980,
        candidatesTokenCount: 210,
        thoughtsTokenCount: 140,
        totalTokenCount: 1330,
      },
    });

    const { extractWorkloads } = await import("../../src/lib/ai/gemini");
    const result = await extractWorkloads({
      description: "OpenAI GPT-4o Mini for chat.",
    });

    expect("success" in result && result.success).toBe(true);
    if ("success" in result && result.success) {
      expect(result.usage).toEqual({
        promptTokens: 980,
        completionTokens: 350,
        totalTokens: 1330,
      });
    }
  });
});
