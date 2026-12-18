import { describe, expect, it } from "vitest";
import type { CostFormSchema } from "../../src/forms/cost-form.schema";
import {
  MIN_CACHEABLE_PREFIX_TOKENS,
  allocateCentsExactly,
  calculateBatchCost,
  calculatePromptCachingCost,
  findAlternativeModels,
  optimizePortfolio,
  optimizeWorkload,
  resolvePricingForRequestLength,
} from "../../src/lib/cost-engine/optimizer";
import { calculateMonthlyCost } from "../../src/lib/cost-engine/types";
import { pricingRegistry } from "../../src/lib/pricing/registry";
import type { PricingRecord } from "../../src/lib/pricing/types";

describe("Prompt Caching, Batch, Precision & Reconciliation Regression", () => {
  const gpt63Astra = pricingRegistry.getModel("gpt-6.3-astra", "openai")!;
  const gpt62Sol = pricingRegistry.getModel("gpt-6.2-sol", "openai")!;
  const anthropicSonnet55 = pricingRegistry.getModel("claude-sonnet-5-5", "anthropic")!;
  const ministral8b = pricingRegistry.getModel("ministral-8b-latest", "mistral")!;
  const deepseekV4Pro = pricingRegistry.getModel("deepseek-v4-pro", "deepseek")!;
  const gemini4Hydrogen = pricingRegistry.getModel("gemini-4-hydrogen", "google-gemini")!;
  const groqOss120b = pricingRegistry.getModel("openai/gpt-oss-120b", "groq")!;

  it("accounts for cache-write overhead when cachedWritePricePerMillion is configured", () => {
    // Claude Sonnet 5.5: $2.00/M input, $2.50/M 5m cache-write (1.25x), $0.10/M cache-read (0.05x)
    // 1,000 req * 4,000 in = 4M tokens; 50% repeated = 2M prefix tokens:
    // Non-prefix: 2M * $2.00/M = $4.00
    // Cache hit (50% of 2M = 1M): 1M * $0.10/M = $0.10
    // Cache write (50% of 2M = 1M): 1M * $2.50/M = $2.50
    // Total = $6.60 vs Uncached 4M * $2.00/M = $8.00 => savings = $1.40
    const result = calculatePromptCachingCost({
      monthlyRequests: 1000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: anthropicSonnet55,
      cacheHitRate: 0.5,
    });

    expect(result.applied).toBe(true);
    expect(result.monthlyInputCostRaw).toBeCloseTo(6.6, 6);
    expect(result.savingsRaw).toBeCloseTo(1.4, 6);
  });

  it("skips caching when cache-write overhead exceeds cache-read savings", () => {
    const expensiveWriteModel: PricingRecord = {
      ...gpt62Sol,
      provider: "custom-cache",
      inputPricePerMillion: 5.0,
      cachedWritePricePerMillion: 12.0,
      cachedInputPricePerMillion: 2.5,
      pricingConditions: ["cache-read-available", "cache-write-required"],
    };

    const result = calculatePromptCachingCost({
      monthlyRequests: 1000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: expensiveWriteModel,
      cacheHitRate: 0.2,
    });

    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.skippedReason).toContain("exceeds cache-read savings");
  });

  it("does not assume free cache writes when required cache-write pricing is unknown", () => {
    const unknownWriteModel: PricingRecord = {
      ...anthropicSonnet55,
      cachedWritePricePerMillion: undefined,
    };
    const result = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: unknownWriteModel,
      cacheHitRate: 0.5,
    });

    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.monthlyInputCostRaw).toBe(result.uncachedInputCostRaw);
    expect(result.skippedReason).toContain("required cache-write pricing is unknown");
  });

  it("enforces model-specific minimum cacheable token thresholds (1,024 vs Gemini 4,096)", () => {
    // 2,000 tokens * 40% = 800 tokens/req < 1,024 OpenAI threshold
    const openAiShort = calculatePromptCachingCost({
      monthlyRequests: 1_000_000,
      averageInputTokens: 2000,
      repeatedInputPrefix: 40,
      pricing: gpt63Astra,
    });

    expect(openAiShort.prefixTokensPerRequest).toBe(800);
    expect(openAiShort.prefixTokensPerRequest).toBeLessThan(MIN_CACHEABLE_PREFIX_TOKENS);
    expect(openAiShort.applied).toBe(false);
    expect(openAiShort.skippedReason).toContain("minimum cacheable threshold");

    // 4,000 tokens * 50% = 2,000 tokens/req >= 1,024 BUT < 4,096 Gemini 4 minimum
    const geminiShort = calculatePromptCachingCost({
      monthlyRequests: 100_000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: gemini4Hydrogen,
    });
    expect(geminiShort.prefixTokensPerRequest).toBe(2000);
    expect(geminiShort.applied).toBe(false);
    expect(geminiShort.skippedReason).toContain("4096-token minimum");
  });

  it("skips prompt caching when hourly TTL storage charges require unknown TTL hours", () => {
    const storageModel: PricingRecord = {
      ...gemini4Hydrogen,
      cacheStoragePricePerMillionPerHour: 1.0,
    };

    const result = calculatePromptCachingCost({
      monthlyRequests: 10_000,
      averageInputTokens: 10_000,
      repeatedInputPrefix: 50,
      pricing: storageModel,
    });
    expect(result.applied).toBe(false);
    expect(result.skippedReason).toContain("hourly cache storage fee");
  });

  it("skips prompt caching on models without verified cache-read support", () => {
    // Ministral 3 8B has pricingConditions: [] in registry
    const result = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: ministral8b,
    });

    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.skippedReason).toContain("not supported or verified");
  });

  it("applies long-context tiered pricing accurately past documented thresholds", () => {
    const shortContext = resolvePricingForRequestLength(gpt62Sol, 50_000);
    expect(shortContext.inputPricePerMillion).toBe(2.0);
    expect(shortContext.outputPricePerMillion).toBe(10.0);

    const longContext = resolvePricingForRequestLength(gpt62Sol, 300_000);
    expect(longContext.inputPricePerMillion).toBe(4.0);
    expect(longContext.outputPricePerMillion).toBe(15.0);
    expect(longContext.cachedInputPricePerMillion).toBe(0.2);
  });

  it("preserves fractional monetary precision across intermediate portfolio aggregation", () => {
    // GPT-6.2 Sol ($2.00/M in, $10.00/M out):
    // 100 req * (10 in + 2 out) = 1,000 in ($0.002) + 200 out ($0.002) = $0.004 raw/month
    const smallWorkload: CostFormSchema = {
      provider: "openai",
      model: "gpt-6.2-sol",
      monthlyRequests: 100,
      averageInputTokens: 10,
      averageOutputTokens: 2,
      taskType: "chat",
      qualityRequirement: "frontier",
      repeatedInputPrefix: 0,
      batchEligibleRequests: 0,
    };

    const single = optimizeWorkload(smallWorkload, 0);
    expect(single.baselineMonthlyCostRaw).toBeCloseTo(0.004, 6);
    expect(single.baselineAnnualCost).toBe(0.05); // 0.004 * 12 = 0.048 -> $0.05 (not $0.00)

    const portfolio = optimizePortfolio([smallWorkload, smallWorkload, smallWorkload]);
    // 3 * $0.004 = $0.012 -> $0.01 monthly (not $0.00)
    expect(portfolio.currentMonthlyCost).toBe(0.01);
    expect(portfolio.currentAnnualCost).toBe(0.14); // 0.012 * 12 = 0.144 -> $0.14
  });

  it("skips batch optimization without fake 50% fallback when batch pricing is unsupported", () => {
    // DeepSeek V4 Pro does not expose Batch API rates
    const batchResult = calculateBatchCost({
      monthlyInputTokens: 2_000_000_000,
      monthlyOutputTokens: 500_000_000,
      batchEligibleRequests: 30,
      pricing: deepseekV4Pro,
    });

    expect(batchResult.applied).toBe(false);
    expect(batchResult.savingsRaw).toBe(0);
    expect(batchResult.monthlyCostRaw).toBe(
      calculateMonthlyCost({
        monthlyInputTokens: 2_000_000_000,
        monthlyOutputTokens: 500_000_000,
        inputPricePerMillion: deepseekV4Pro.inputPricePerMillion,
        outputPricePerMillion: deepseekV4Pro.outputPricePerMillion,
      })
    );
    expect(batchResult.skippedReason).toContain("verified batch pricing is not configured");
  });

  it("enforces mutually exclusive batch and caching segments on Groq and production 80/20 routing", () => {
    const groqRun = optimizeWorkload({
      provider: "groq",
      model: groqOss120b.modelId,
      monthlyRequests: 100_000,
      averageInputTokens: 4000,
      averageOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "frontier",
      repeatedInputPrefix: 50,
      batchEligibleRequests: 40,
    });
    expect(groqRun.recommendations.some((r) => r.includes("prohibits combining batch and caching"))).toBe(true);

    const routed = optimizeWorkload({
      provider: "openai",
      model: "gpt-6.3-astra",
      monthlyRequests: 100_000,
      averageInputTokens: 4000,
      averageOutputTokens: 500,
      taskType: "code-generation",
      qualityRequirement: "good-enough",
      repeatedInputPrefix: 40,
      batchEligibleRequests: 25,
    });

    expect(routed.routing.applied).toBe(true);
    expect(routed.routing.routedSharePct).toBe(80);
    expect(routed.routing.retainedSharePct).toBe(20);
    expect(routed.breakdownRaw.intelligentRouting).toBeGreaterThan(0);
    expect(routed.breakdownRaw.modelSubstitution).toBe(0);

    const portfolio = optimizePortfolio([routed.workload]);
    expect(portfolio.breakdown.intelligentRouting).toBe(routed.breakdown.intelligentRouting);
    const totalAttributionCents =
      Math.round(portfolio.breakdown.modelSubstitution * 100) +
      Math.round(portfolio.breakdown.intelligentRouting * 100) +
      Math.round(portfolio.breakdown.promptCaching * 100) +
      Math.round(portfolio.breakdown.batchProcessing * 100) +
      Math.round(portfolio.breakdown.meterlineDiscount * 100);
    expect(totalAttributionCents).toBe(Math.round(portfolio.monthlySavings * 100));
  });

  it("never recommends retired or historical models as alternatives", () => {
    const alts = findAlternativeModels(
      {
        provider: "openai",
        model: "gpt-6.3-astra",
        monthlyRequests: 50_000,
        averageInputTokens: 1500,
        averageOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: "cheapest",
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      },
      gpt63Astra
    );

    const historicalIds = new Set(pricingRegistry.getHistoricalModels().map((m) => m.modelId));
    expect(alts.length).toBeGreaterThan(0);
    for (const alt of alts) {
      expect(historicalIds.has(alt.modelId)).toBe(false);
    }
  });

  it("eliminates one-cent discrepancies between incremental breakdown items and total displayed savings", () => {
    const allocated = allocateCentsExactly([10.006, 2.003, 0], 1201);
    expect(allocated).toEqual([1001, 200, 0]);
    expect(allocated.reduce((a, b) => a + b, 0)).toBe(1201);

    const fractionalPortfolio = optimizePortfolio([
      {
        provider: "openai",
        model: "gpt-6.3-astra",
        monthlyRequests: 13_333,
        averageInputTokens: 3_111,
        averageOutputTokens: 377,
        taskType: "chat",
        qualityRequirement: "good-enough",
        repeatedInputPrefix: 40,
        batchEligibleRequests: 0,
      },
      {
        provider: "anthropic",
        model: "claude-sonnet-5-5",
        monthlyRequests: 7_777,
        averageInputTokens: 2_345,
        averageOutputTokens: 211,
        taskType: "chat",
        qualityRequirement: "cheapest",
        repeatedInputPrefix: 50,
        batchEligibleRequests: 15,
      },
    ]);

    const breakdownSumCents =
      Math.round(fractionalPortfolio.breakdown.modelSubstitution * 100) +
      Math.round(fractionalPortfolio.breakdown.intelligentRouting * 100) +
      Math.round(fractionalPortfolio.breakdown.promptCaching * 100) +
      Math.round(fractionalPortfolio.breakdown.batchProcessing * 100) +
      Math.round(fractionalPortfolio.breakdown.meterlineDiscount * 100);

    expect(breakdownSumCents).toBe(Math.round(fractionalPortfolio.monthlySavings * 100));
    expect(
      Math.round(fractionalPortfolio.currentMonthlyCost * 100) -
        Math.round(fractionalPortfolio.optimizedMonthlyCost * 100)
    ).toBe(Math.round(fractionalPortfolio.monthlySavings * 100));
  });
});
