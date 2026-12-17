import { describe, expect, it } from "vitest";
import type { CostFormSchema } from "../../src/forms/cost-form.schema";
import {
  MIN_CACHEABLE_PREFIX_TOKENS,
  allocateCentsExactly,
  calculateBatchCost,
  calculatePromptCachingCost,
  optimizePortfolio,
  optimizeWorkload,
} from "../../src/lib/cost-engine/optimizer";
import { calculateMonthlyCost } from "../../src/lib/cost-engine/types";
import { pricingRegistry } from "../../src/lib/pricing/registry";
import type { PricingRecord } from "../../src/lib/pricing/types";

describe("Prompt Caching, Batch, Precision & Reconciliation Regression", () => {
  const gpt4o = pricingRegistry.getModel("gpt-4o")!;
  const anthropicSonnet = pricingRegistry.getModel("claude-3-sonnet-20240229")!;
  const mistralLarge = pricingRegistry.getModel("mistral-large-2402")!;

  it("accounts for cache-write overhead when cachedWritePricePerMillion is configured", () => {
    const modelWithCacheWrite: PricingRecord = {
      ...gpt4o,
      provider: "custom-cache",
      inputPricePerMillion: 5.0,
      cachedWritePricePerMillion: 6.25, // 1.25x $5.00 input rate
      cachedInputPricePerMillion: 0.5,
      pricingConditions: ["cache-read-available", "cache-write-required"],
    };

    const result = calculatePromptCachingCost({
      monthlyRequests: 1000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50, // 2,000 tokens/req >= 1024
      pricing: modelWithCacheWrite,
      cacheHitRate: 0.5,
    });

    expect(result.applied).toBe(true);
    // 4M total input tokens: 2M non-prefix ($10.00), 1M cache-hit ($0.50), 1M cache-write ($6.25) => $16.75
    // Uncached 4M tokens at $5.00/M = $20.00, net savings = $3.25 (not $4.50 from free cache writes)
    expect(result.monthlyInputCostRaw).toBeCloseTo(16.75, 6);
    expect(result.savingsRaw).toBeCloseTo(3.25, 6);
  });

  it("skips caching when cache-write overhead exceeds cache-read savings", () => {
    const expensiveWriteModel: PricingRecord = {
      ...gpt4o,
      provider: "custom-cache",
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
    // Anthropic requires cache-write pricing and registry leaves cachedWritePricePerMillion undefined
    const result = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: anthropicSonnet,
      cacheHitRate: 0.5,
    });

    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.monthlyInputCostRaw).toBe(result.uncachedInputCostRaw);
    expect(result.skippedReason).toContain("required cache-write pricing is unknown");
  });

  it("enforces minimum cacheable token threshold even with high repeated-prefix percentage", () => {
    // 2,000 tokens * 40% = 800 tokens/req < 1,024 minimum cacheable prefix threshold
    const result = calculatePromptCachingCost({
      monthlyRequests: 1_000_000,
      averageInputTokens: 2000,
      repeatedInputPrefix: 40,
      pricing: gpt4o,
    });

    expect(result.prefixTokensPerRequest).toBe(800);
    expect(result.prefixTokensPerRequest).toBeLessThan(MIN_CACHEABLE_PREFIX_TOKENS);
    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.skippedReason).toContain("minimum cacheable threshold");
  });

  it("skips prompt caching on models without verified cache-read support", () => {
    // Mistral Large has pricingConditions: [] in registry
    const result = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: mistralLarge,
    });

    expect(result.applied).toBe(false);
    expect(result.savingsRaw).toBe(0);
    expect(result.skippedReason).toContain("not supported or verified");
  });

  it("applies configurable cache-hit assumptions when prefix meets threshold", () => {
    const lowHit = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50, // 2,000 prefix tokens/req >= 1024
      pricing: gpt4o,
      cacheHitRate: 0.25,
    });
    const highHit = calculatePromptCachingCost({
      monthlyRequests: 10000,
      averageInputTokens: 4000,
      repeatedInputPrefix: 50,
      pricing: gpt4o,
      cacheHitRate: 0.8,
    });

    expect(lowHit.applied).toBe(true);
    expect(highHit.applied).toBe(true);
    expect(highHit.savingsRaw).toBeGreaterThan(lowHit.savingsRaw);
  });

  it("preserves fractional monetary precision across intermediate portfolio aggregation", () => {
    // Each workload costs $0.004/month raw (< $0.01), which would round to $0.00 if rounded early
    const smallWorkload: CostFormSchema = {
      provider: "openai",
      model: "gpt-4o",
      monthlyRequests: 100,
      averageInputTokens: 8,
      averageOutputTokens: 2, // 800 in ($0.002) + 200 out ($0.002) = $0.004 raw/month at live $2.50/$10.00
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
    const batchResult = calculateBatchCost({
      monthlyInputTokens: 2_000_000_000,
      monthlyOutputTokens: 500_000_000,
      batchEligibleRequests: 30,
      pricing: mistralLarge,
    });

    expect(batchResult.applied).toBe(false);
    expect(batchResult.savingsRaw).toBe(0);
    expect(batchResult.monthlyCostRaw).toBe(
      calculateMonthlyCost({
        monthlyInputTokens: 2_000_000_000,
        monthlyOutputTokens: 500_000_000,
        inputPricePerMillion: mistralLarge.inputPricePerMillion,
        outputPricePerMillion: mistralLarge.outputPricePerMillion,
      })
    );
    expect(batchResult.skippedReason).toContain("verified batch pricing is not configured");
  });

  it("applies verified OpenAI Batch API 50% rates and production 80/20 intelligent routing without double counting", () => {
    const gpt4oMini = pricingRegistry.getModel("gpt-4o-mini")!;
    const batchVerified = calculateBatchCost({
      monthlyInputTokens: 1_000_000,
      monthlyOutputTokens: 500_000,
      batchEligibleRequests: 40,
      pricing: gpt4oMini,
    });
    expect(batchVerified.applied).toBe(true);
    expect(batchVerified.savingsRaw).toBeGreaterThan(0);

    // Code generation with good-enough quality triggers 80/20 intelligent routing + batch + caching cleanly
    const routed = optimizeWorkload({
      provider: "openai",
      model: "gpt-4o",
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

  it("reconciles baseline, optimization levers, Meterline discount, and final optimized cost", () => {
    const workload: CostFormSchema = {
      provider: "openai",
      model: "gpt-4o",
      monthlyRequests: 1_000_000,
      averageInputTokens: 4000, // 40% repeated = 1,600 tokens/req >= 1024
      averageOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good-enough",
      repeatedInputPrefix: 40,
      batchEligibleRequests: 30,
    };

    const result = optimizeWorkload(workload, 0);

    // Raw lever reconciliation before Meterline
    const rawBeforeMeterlineReconciled =
      result.baselineMonthlyCostRaw -
      result.breakdownRaw.modelSubstitution -
      result.breakdownRaw.promptCaching -
      result.breakdownRaw.batchProcessing;
    expect(result.optimizedMonthlyCostBeforeMeterlineRaw).toBeCloseTo(
      rawBeforeMeterlineReconciled,
      8
    );

    // Meterline 20% discount reconciliation
    expect(result.meterlineDiscountMonthlyRaw).toBeCloseTo(
      result.optimizedMonthlyCostBeforeMeterlineRaw * 0.2,
      8
    );
    expect(result.optimizedMonthlyCostRaw).toBeCloseTo(
      result.optimizedMonthlyCostBeforeMeterlineRaw - result.meterlineDiscountMonthlyRaw,
      8
    );

    // Portfolio reconciliation
    const portfolio = optimizePortfolio([workload]);
    expect(portfolio.optimizedMonthlyCost).toBeCloseTo(
      portfolio.optimizedMonthlyCostBeforeMeterline - portfolio.meterlineDiscountAmount,
      1
    );
    expect(portfolio.monthlySavings).toBeCloseTo(
      portfolio.currentMonthlyCost - portfolio.optimizedMonthlyCost,
      1
    );
  });

  it("eliminates one-cent discrepancies between incremental breakdown items and total displayed savings", () => {
    // Reproduce exact sub-cent remainders summing to +1 cent ($10.006 + $2.003 = $12.009 -> $12.01)
    const allocated = allocateCentsExactly([10.006, 2.003, 0], 1201);
    expect(allocated).toEqual([1001, 200, 0]);
    expect(allocated.reduce((a, b) => a + b, 0)).toBe(1201);

    // Zero-savings components never receive positive rounding adjustments
    const zeroSafe = allocateCentsExactly([0.004, 0, 0], 1);
    expect(zeroSafe).toEqual([1, 0, 0]);

    // End-to-end fractional portfolio across odd token/request counts
    const fractionalPortfolio = optimizePortfolio([
      {
        provider: "openai",
        model: "gpt-4o",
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
        model: "claude-3-sonnet-20240229",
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
      Math.round(fractionalPortfolio.breakdown.promptCaching * 100) +
      Math.round(fractionalPortfolio.breakdown.batchProcessing * 100) +
      Math.round(fractionalPortfolio.breakdown.meterlineDiscount * 100);

    const beforeMeterlineSumCents =
      Math.round(fractionalPortfolio.breakdown.modelSubstitution * 100) +
      Math.round(fractionalPortfolio.breakdown.promptCaching * 100) +
      Math.round(fractionalPortfolio.breakdown.batchProcessing * 100);

    expect(beforeMeterlineSumCents).toBe(
      Math.round(fractionalPortfolio.monthlySavingsBeforeMeterline * 100)
    );
    expect(breakdownSumCents).toBe(Math.round(fractionalPortfolio.monthlySavings * 100));
    expect(
      Math.round(fractionalPortfolio.currentMonthlyCost * 100) -
        Math.round(fractionalPortfolio.optimizedMonthlyCost * 100)
    ).toBe(Math.round(fractionalPortfolio.monthlySavings * 100));
    expect(
      Math.round(fractionalPortfolio.optimizedMonthlyCostBeforeMeterline * 100) -
        Math.round(fractionalPortfolio.meterlineDiscountAmount * 100)
    ).toBe(Math.round(fractionalPortfolio.optimizedMonthlyCost * 100));
  });
});
