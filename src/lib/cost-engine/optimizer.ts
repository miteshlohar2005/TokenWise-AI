import type { CostFormSchema } from "../../forms/cost-form.schema";
import { pricingRegistry } from "../pricing/registry";
import type { PricingRecord } from "../pricing/types";
import {
  calculateCostPerMillion,
  calculateMonthlyCost,
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  isModelSuitableForTask,
  roundToCents,
  willContextWindowBeExceeded,
} from "./types";

export const DEFAULT_CACHE_HIT_RATE = 0.5;
export const MIN_CACHEABLE_PREFIX_TOKENS = 1024;
export const METERLINE_COMMITTED_DISCOUNT_RATE = 0.2;

/**
 * Applies long-context tier pricing (e.g. >272K on OpenAI GPT-6 or >100K on Claude Haiku 5.5)
 * deterministically from verified registry thresholds before calculating workload costs.
 */
export function resolvePricingForRequestLength(
  pricing: PricingRecord,
  averageInputTokens: number
): PricingRecord {
  if (
    pricing.longContextThresholdTokens !== undefined &&
    averageInputTokens > pricing.longContextThresholdTokens &&
    pricing.longContextInputPricePerMillion !== undefined &&
    pricing.longContextOutputPricePerMillion !== undefined
  ) {
    const inputRatio =
      pricing.inputPricePerMillion > 0
        ? pricing.longContextInputPricePerMillion / pricing.inputPricePerMillion
        : 1;
    const outputRatio =
      pricing.outputPricePerMillion > 0
        ? pricing.longContextOutputPricePerMillion / pricing.outputPricePerMillion
        : 1;

    return {
      ...pricing,
      inputPricePerMillion: pricing.longContextInputPricePerMillion,
      outputPricePerMillion: pricing.longContextOutputPricePerMillion,
      cachedInputPricePerMillion:
        pricing.longContextCachedInputPricePerMillion ?? pricing.cachedInputPricePerMillion,
      cachedWritePricePerMillion:
        pricing.cachedWritePricePerMillion !== undefined
          ? pricing.cachedWritePricePerMillion * inputRatio
          : undefined,
      batchInputPricePerMillion:
        pricing.batchInputPricePerMillion !== undefined
          ? pricing.batchInputPricePerMillion * inputRatio
          : undefined,
      batchOutputPricePerMillion:
        pricing.batchOutputPricePerMillion !== undefined
          ? pricing.batchOutputPricePerMillion * outputRatio
          : undefined,
    };
  }
  return pricing;
}

export interface PromptCachingInput {
  monthlyRequests: number;
  averageInputTokens: number;
  repeatedInputPrefix: number;
  pricing: PricingRecord;
  cacheHitRate?: number;
  requestFraction?: number;
}

export interface PromptCachingResult {
  applied: boolean;
  monthlyInputCostRaw: number;
  uncachedInputCostRaw: number;
  savingsRaw: number;
  prefixTokensPerRequest: number;
  cacheableTokens: number;
  cacheHitTokens: number;
  cacheMissPrefixTokens: number;
  skippedReason: string | null;
}

export interface BatchProcessingInput {
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  batchEligibleRequests: number;
  pricing: PricingRecord;
}

export interface BatchProcessingResult {
  applied: boolean;
  monthlyCostRaw: number;
  unbatchedCostRaw: number;
  savingsRaw: number;
  batchInputTokens: number;
  batchOutputTokens: number;
  skippedReason: string | null;
}

export interface ModelRecommendationItem {
  modelId: string;
  displayName: string;
  provider: string;
  tier: PricingRecord["tier"];
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  cachedInputPricePerMillion?: number;
  contextWindow: number;
  supportedTaskTypes: string[];
  estimatedMonthlyCost: number;
  estimatedAnnualCost: number;
  estimatedMonthlySavings: number;
  estimatedSavingsPercentage: number;
  qualityTradeOff: string;
  sourceUrl: string;
  verificationDate: string;
}

export interface WorkloadRoutingPlan {
  applied: boolean;
  routedSharePct: number;
  retainedSharePct: number;
  routedModelId: string | null;
  retainedModelId: string;
  reason: string;
}

export interface WorkloadOptimizationResult {
  workloadIndex: number;
  workload: CostFormSchema;
  currentPricing: PricingRecord;
  optimizedPricing: PricingRecord;
  routing: WorkloadRoutingPlan;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  baselineMonthlyCostRaw: number;
  baselineMonthlyCost: number;
  baselineAnnualCost: number;
  optimizedMonthlyCostBeforeMeterlineRaw: number;
  optimizedMonthlyCostBeforeMeterline: number;
  meterlineDiscountMonthlyRaw: number;
  meterlineDiscountMonthly: number;
  optimizedMonthlyCostRaw: number;
  optimizedMonthlyCost: number;
  optimizedAnnualCost: number;
  monthlySavingsBeforeMeterline: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  breakdownRaw: {
    modelSubstitution: number;
    intelligentRouting: number;
    promptCaching: number;
    batchProcessing: number;
    meterlineDiscount: number;
  };
  breakdown: {
    modelSubstitution: number;
    intelligentRouting: number;
    promptCaching: number;
    batchProcessing: number;
    meterlineDiscount: number;
  };
  recommendations: string[];
  skippedReasons: string[];
  alternativeModels: ModelRecommendationItem[];
}

export interface PricingSourceSummary {
  provider: string;
  modelId: string;
  displayName: string;
  sourceUrl: string;
  verificationDate: string;
  verificationStatus: PricingRecord["verificationStatus"];
}

export interface PortfolioOptimizationResult {
  workloadCount: number;
  totalMonthlyInputTokens: number;
  totalMonthlyOutputTokens: number;
  currentMonthlyCost: number;
  currentAnnualCost: number;
  optimizedMonthlyCostBeforeMeterline: number;
  meterlineDiscountAmount: number;
  optimizedMonthlyCost: number;
  optimizedAnnualCost: number;
  monthlySavingsBeforeMeterline: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  breakdown: {
    modelSubstitution: number;
    intelligentRouting: number;
    promptCaching: number;
    batchProcessing: number;
    meterlineDiscount: number;
  };
  workloads: WorkloadOptimizationResult[];
  alternativeModels: ModelRecommendationItem[];
  pricingSources: PricingSourceSummary[];
  assumptions: string[];
  skippedReasons: string[];
}

function isTierAllowedForQuality(
  candidateTier: PricingRecord["tier"],
  qualityRequirement: CostFormSchema["qualityRequirement"]
): boolean {
  if (qualityRequirement === "frontier") {
    return candidateTier === "flagship";
  }
  if (qualityRequirement === "good-enough") {
    return candidateTier === "flagship" || candidateTier === "mid-tier";
  }
  return candidateTier === "mid-tier" || candidateTier === "economical";
}

function getQualityTradeOffLabel(
  candidateTier: PricingRecord["tier"],
  currentTier: PricingRecord["tier"]
): string {
  if (candidateTier === currentTier) {
    return "Same capability tier at lower provider rate";
  }
  if (candidateTier === "flagship") {
    return "Full frontier capability";
  }
  if (candidateTier === "mid-tier") {
    return "Balanced capability and lower cost";
  }
  return "Most economical tier; verify accuracy on complex reasoning";
}

function centsToDollars(cents: number): number {
  return cents / 100;
}

/**
 * Distributes an integer cent total across positive raw dollar components using
 * largest-remainder allocation so displayed breakdown items reconcile exactly.
 */
export function allocateCentsExactly(
  rawAmounts: number[],
  targetCents: number
): number[] {
  const safeTarget = Math.max(0, Math.round(targetCents));
  const exactCents = rawAmounts.map((v) => Math.max(0, v * 100));
  const allocated = exactCents.map((v) => Math.floor(v));
  let diff = safeTarget - allocated.reduce((sum, v) => sum + v, 0);

  if (diff > 0) {
    const eligible = rawAmounts
      .map((raw, index) => ({
        index,
        raw,
        remainder: exactCents[index] - allocated[index],
      }))
      .filter((entry) => entry.raw > 0)
      .sort((a, b) => b.remainder - a.remainder || a.index - b.index);

    let cursor = 0;
    while (diff > 0 && eligible.length > 0) {
      allocated[eligible[cursor % eligible.length].index] += 1;
      diff -= 1;
      cursor += 1;
    }
  } else if (diff < 0) {
    const reducible = allocated
      .map((cents, index) => ({
        index,
        cents,
        remainder: exactCents[index] - cents,
      }))
      .sort((a, b) => a.remainder - b.remainder || b.index - a.index);

    let cursor = 0;
    while (diff < 0 && reducible.some((entry) => allocated[entry.index] > 0)) {
      const target = reducible[cursor % reducible.length];
      if (allocated[target.index] > 0) {
        allocated[target.index] -= 1;
        diff += 1;
      }
      cursor += 1;
    }
  }

  return allocated;
}

function reconcileMonthlySummary(input: {
  baselineRaw: number;
  modelSubRaw: number;
  routingRaw: number;
  cachingRaw: number;
  batchRaw: number;
  beforeMeterlineRaw: number;
  optimizedRaw: number;
}) {
  const baselineCents = Math.round(roundToCents(input.baselineRaw) * 100);
  const beforeMeterlineCents = Math.round(roundToCents(input.beforeMeterlineRaw) * 100);
  const optimizedCents = Math.round(roundToCents(input.optimizedRaw) * 100);

  const savingsBeforeMeterlineCents = Math.max(0, baselineCents - beforeMeterlineCents);
  const meterlineDiscountCents = Math.max(0, beforeMeterlineCents - optimizedCents);
  const totalSavingsCents = Math.max(0, baselineCents - optimizedCents);

  const [modelSubCents, routingCents, cachingCents, batchCents] = allocateCentsExactly(
    [input.modelSubRaw, input.routingRaw, input.cachingRaw, input.batchRaw],
    savingsBeforeMeterlineCents
  );

  return {
    baselineMonthlyCost: centsToDollars(baselineCents),
    optimizedMonthlyCostBeforeMeterline: centsToDollars(beforeMeterlineCents),
    meterlineDiscountMonthly: centsToDollars(meterlineDiscountCents),
    optimizedMonthlyCost: centsToDollars(optimizedCents),
    monthlySavingsBeforeMeterline: centsToDollars(savingsBeforeMeterlineCents),
    monthlySavings: centsToDollars(totalSavingsCents),
    breakdown: {
      modelSubstitution: centsToDollars(modelSubCents),
      intelligentRouting: centsToDollars(routingCents),
      promptCaching: centsToDollars(cachingCents),
      batchProcessing: centsToDollars(batchCents),
      meterlineDiscount: centsToDollars(meterlineDiscountCents),
    },
  };
}

export function calculatePromptCachingCost({
  monthlyRequests,
  averageInputTokens,
  repeatedInputPrefix,
  pricing,
  cacheHitRate = DEFAULT_CACHE_HIT_RATE,
  requestFraction = 1,
}: PromptCachingInput): PromptCachingResult {
  const effectiveRequests = Math.floor(monthlyRequests * requestFraction);
  const monthlyInputTokens = calculateMonthlyInputTokens(
    effectiveRequests,
    averageInputTokens
  );
  const uncachedInputCostRaw = calculateCostPerMillion(
    monthlyInputTokens,
    pricing.inputPricePerMillion
  );

  const prefixTokensPerRequest = Math.floor(
    averageInputTokens * (repeatedInputPrefix / 100)
  );

  if (repeatedInputPrefix <= 0 || monthlyInputTokens <= 0) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens: 0,
      cacheHitTokens: 0,
      cacheMissPrefixTokens: 0,
      skippedReason: null,
    };
  }

  const supportsCacheRead =
    pricing.cachedInputPricePerMillion !== undefined &&
    (pricing.pricingConditions?.includes("cache-read-available") ?? false);

  if (!supportsCacheRead) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens: 0,
      cacheHitTokens: 0,
      cacheMissPrefixTokens: 0,
      skippedReason: `Prompt caching is not supported or verified for ${pricing.displayName}.`,
    };
  }

  const requiresCacheWrite =
    pricing.provider === "anthropic" ||
    (pricing.pricingConditions?.includes("cache-write-required") ?? false);

  if (requiresCacheWrite && pricing.cachedWritePricePerMillion === undefined) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens: 0,
      cacheHitTokens: 0,
      cacheMissPrefixTokens: 0,
      skippedReason: `Prompt caching skipped for ${pricing.displayName}: required cache-write pricing is unknown.`,
    };
  }

  if (
    pricing.cacheStoragePricePerMillionPerHour !== undefined &&
    pricing.cacheStoragePricePerMillionPerHour > 0
  ) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens: 0,
      cacheHitTokens: 0,
      cacheMissPrefixTokens: 0,
      skippedReason: `Prompt caching skipped for ${pricing.displayName}: hourly cache storage fee ($${pricing.cacheStoragePricePerMillionPerHour}/M/hr) requires explicit TTL duration.`,
    };
  }

  const minPrefixThreshold =
    pricing.minCacheablePrefixTokens ?? MIN_CACHEABLE_PREFIX_TOKENS;

  if (prefixTokensPerRequest < minPrefixThreshold) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens: 0,
      cacheHitTokens: 0,
      cacheMissPrefixTokens: 0,
      skippedReason: `Prompt caching skipped: repeated prefix (${prefixTokensPerRequest} tokens/request) is below the ${minPrefixThreshold}-token minimum cacheable threshold.`,
    };
  }

  const boundedHitRate = Math.max(0, Math.min(1, cacheHitRate));
  const cacheableTokens = prefixTokensPerRequest * effectiveRequests;
  const cacheHitTokens = Math.floor(cacheableTokens * boundedHitRate);
  const cacheMissPrefixTokens = cacheableTokens - cacheHitTokens;
  const nonPrefixTokens = monthlyInputTokens - cacheableTokens;

  // Never assume cache-write / cache-miss tokens are free.
  const writeOrMissPrice =
    pricing.cachedWritePricePerMillion ?? pricing.inputPricePerMillion;

  const cachedInputCostRaw =
    calculateCostPerMillion(nonPrefixTokens, pricing.inputPricePerMillion) +
    calculateCostPerMillion(cacheHitTokens, pricing.cachedInputPricePerMillion!) +
    calculateCostPerMillion(cacheMissPrefixTokens, writeOrMissPrice);

  const savingsRaw = uncachedInputCostRaw - cachedInputCostRaw;

  if (savingsRaw <= 0) {
    return {
      applied: false,
      monthlyInputCostRaw: uncachedInputCostRaw,
      uncachedInputCostRaw,
      savingsRaw: 0,
      prefixTokensPerRequest,
      cacheableTokens,
      cacheHitTokens,
      cacheMissPrefixTokens,
      skippedReason: `Prompt caching skipped for ${pricing.displayName}: cache-write overhead exceeds cache-read savings at ${(boundedHitRate * 100).toFixed(0)}% hit rate.`,
    };
  }

  return {
    applied: true,
    monthlyInputCostRaw: cachedInputCostRaw,
    uncachedInputCostRaw,
    savingsRaw,
    prefixTokensPerRequest,
    cacheableTokens,
    cacheHitTokens,
    cacheMissPrefixTokens,
    skippedReason: null,
  };
}

export function calculateBatchCost({
  monthlyInputTokens,
  monthlyOutputTokens,
  batchEligibleRequests,
  pricing,
}: BatchProcessingInput): BatchProcessingResult {
  const unbatchedCostRaw = calculateMonthlyCost({
    monthlyInputTokens,
    monthlyOutputTokens,
    inputPricePerMillion: pricing.inputPricePerMillion,
    outputPricePerMillion: pricing.outputPricePerMillion,
  });

  if (batchEligibleRequests <= 0) {
    return {
      applied: false,
      monthlyCostRaw: unbatchedCostRaw,
      unbatchedCostRaw,
      savingsRaw: 0,
      batchInputTokens: 0,
      batchOutputTokens: 0,
      skippedReason: null,
    };
  }

  const hasBatchPricing =
    pricing.batchInputPricePerMillion !== undefined &&
    pricing.batchOutputPricePerMillion !== undefined;

  if (!hasBatchPricing) {
    return {
      applied: false,
      monthlyCostRaw: unbatchedCostRaw,
      unbatchedCostRaw,
      savingsRaw: 0,
      batchInputTokens: 0,
      batchOutputTokens: 0,
      skippedReason: `Batch optimization skipped for ${pricing.displayName}: verified batch pricing is not configured.`,
    };
  }

  const batchFraction = Math.max(0, Math.min(1, batchEligibleRequests / 100));
  const batchInputTokens = Math.floor(monthlyInputTokens * batchFraction);
  const batchOutputTokens = Math.floor(monthlyOutputTokens * batchFraction);
  const nonBatchInputTokens = monthlyInputTokens - batchInputTokens;
  const nonBatchOutputTokens = monthlyOutputTokens - batchOutputTokens;

  const batchedCostRaw =
    calculateMonthlyCost({
      monthlyInputTokens: nonBatchInputTokens,
      monthlyOutputTokens: nonBatchOutputTokens,
      inputPricePerMillion: pricing.inputPricePerMillion,
      outputPricePerMillion: pricing.outputPricePerMillion,
    }) +
    calculateMonthlyCost({
      monthlyInputTokens: batchInputTokens,
      monthlyOutputTokens: batchOutputTokens,
      inputPricePerMillion: pricing.batchInputPricePerMillion!,
      outputPricePerMillion: pricing.batchOutputPricePerMillion!,
    });

  const savingsRaw = Math.max(0, unbatchedCostRaw - batchedCostRaw);

  return {
    applied: savingsRaw > 0,
    monthlyCostRaw: batchedCostRaw,
    unbatchedCostRaw,
    savingsRaw,
    batchInputTokens,
    batchOutputTokens,
    skippedReason:
      savingsRaw > 0
        ? null
        : `Batch pricing offers no savings over standard rates for ${pricing.displayName}.`,
  };
}

export function findAlternativeModels(
  workload: CostFormSchema,
  currentPricing: PricingRecord
): ModelRecommendationItem[] {
  const monthlyInputTokens = calculateMonthlyInputTokens(
    workload.monthlyRequests,
    workload.averageInputTokens
  );
  const monthlyOutputTokens = calculateMonthlyOutputTokens(
    workload.monthlyRequests,
    workload.averageOutputTokens
  );
  const effectiveBaseline = resolvePricingForRequestLength(
    currentPricing,
    workload.averageInputTokens
  );
  const baselineMonthlyCostRaw = calculateMonthlyCost({
    monthlyInputTokens,
    monthlyOutputTokens,
    inputPricePerMillion: effectiveBaseline.inputPricePerMillion,
    outputPricePerMillion: effectiveBaseline.outputPricePerMillion,
  });

  const seenModels = new Set<string>([currentPricing.modelId]);
  const candidates: Array<{ item: ModelRecommendationItem; rawCost: number; sameProvider: boolean }> =
    [];

  for (const candidate of pricingRegistry.getActiveModels()) {
    if (seenModels.has(`${candidate.provider}:${candidate.modelId}`)) continue;
    seenModels.add(`${candidate.provider}:${candidate.modelId}`);

    if (candidate.modelId === currentPricing.modelId && candidate.provider === currentPricing.provider) {
      continue;
    }
    if (candidate.availabilityStatus !== "active" || candidate.verificationStatus !== "verified") {
      continue;
    }
    if (!isModelSuitableForTask(candidate, workload.taskType)) continue;
    if (
      willContextWindowBeExceeded(
        workload.averageInputTokens,
        workload.averageOutputTokens,
        candidate.contextWindow
      )
    ) {
      continue;
    }
    if (
      candidate.maxOutputTokens !== undefined &&
      workload.averageOutputTokens > candidate.maxOutputTokens
    ) {
      continue;
    }
    if (!isTierAllowedForQuality(candidate.tier, workload.qualityRequirement)) {
      continue;
    }

    const effectiveCandidate = resolvePricingForRequestLength(
      candidate,
      workload.averageInputTokens
    );
    const candidateCostRaw = calculateMonthlyCost({
      monthlyInputTokens,
      monthlyOutputTokens,
      inputPricePerMillion: effectiveCandidate.inputPricePerMillion,
      outputPricePerMillion: effectiveCandidate.outputPricePerMillion,
    });

    if (candidateCostRaw >= baselineMonthlyCostRaw) {
      continue;
    }

    const savingsRaw = baselineMonthlyCostRaw - candidateCostRaw;
    const savingsPct =
      baselineMonthlyCostRaw > 0 ? (savingsRaw / baselineMonthlyCostRaw) * 100 : 0;

    candidates.push({
      rawCost: candidateCostRaw,
      sameProvider: candidate.provider === workload.provider,
      item: {
        modelId: candidate.modelId,
        displayName: candidate.displayName,
        provider: candidate.provider,
        tier: candidate.tier,
        inputPricePerMillion: effectiveCandidate.inputPricePerMillion,
        outputPricePerMillion: effectiveCandidate.outputPricePerMillion,
        cachedInputPricePerMillion: effectiveCandidate.cachedInputPricePerMillion,
        contextWindow: candidate.contextWindow,
        supportedTaskTypes: candidate.supportedTaskTypes,
        estimatedMonthlyCost: roundToCents(candidateCostRaw),
        estimatedAnnualCost: roundToCents(candidateCostRaw * 12),
        estimatedMonthlySavings: roundToCents(savingsRaw),
        estimatedSavingsPercentage: roundToCents(savingsPct),
        qualityTradeOff: getQualityTradeOffLabel(candidate.tier, currentPricing.tier),
        sourceUrl: candidate.sourceUrl,
        verificationDate: candidate.verificationDate,
      },
    });
  }

  candidates.sort((a, b) => {
    if (a.sameProvider !== b.sameProvider) {
      return a.sameProvider ? -1 : 1;
    }
    return a.rawCost - b.rawCost;
  });

  return candidates.slice(0, 3).map((entry) => entry.item);
}

export function optimizeWorkload(
  workload: CostFormSchema,
  workloadIndex = 0
): WorkloadOptimizationResult {
  const currentPricingRaw = pricingRegistry.getModel(workload.model, workload.provider);
  if (!currentPricingRaw) {
    throw new Error(
      `Verified active pricing is not available for model "${workload.model}" (${workload.provider}).`
    );
  }

  const currentPricing = resolvePricingForRequestLength(
    currentPricingRaw,
    workload.averageInputTokens
  );

  const totalRequestTokens = workload.averageInputTokens + workload.averageOutputTokens;
  if (
    willContextWindowBeExceeded(
      workload.averageInputTokens,
      workload.averageOutputTokens,
      currentPricing.contextWindow
    )
  ) {
    throw new Error(
      `Combined input + output tokens (${totalRequestTokens}) exceed ${currentPricing.displayName} context window of ${currentPricing.contextWindow.toLocaleString()} tokens.`
    );
  }

  if (
    currentPricing.maxOutputTokens !== undefined &&
    workload.averageOutputTokens > currentPricing.maxOutputTokens
  ) {
    throw new Error(
      `Average output tokens (${workload.averageOutputTokens}) exceed ${currentPricing.displayName} maximum output limit of ${currentPricing.maxOutputTokens.toLocaleString()} tokens.`
    );
  }

  const monthlyInputTokens = calculateMonthlyInputTokens(
    workload.monthlyRequests,
    workload.averageInputTokens
  );
  const monthlyOutputTokens = calculateMonthlyOutputTokens(
    workload.monthlyRequests,
    workload.averageOutputTokens
  );

  const baselineMonthlyCostRaw = calculateMonthlyCost({
    monthlyInputTokens,
    monthlyOutputTokens,
    inputPricePerMillion: currentPricing.inputPricePerMillion,
    outputPricePerMillion: currentPricing.outputPricePerMillion,
  });

  const recommendations: string[] = [];
  const skippedReasons: string[] = [];

  if (!isModelSuitableForTask(currentPricing, workload.taskType)) {
    skippedReasons.push(
      `Task type "${workload.taskType}" is outside verified task tags for ${currentPricing.displayName}; no lower-tier substitution applied for this task.`
    );
  }

  const alternativeModels = findAlternativeModels(workload, currentPricing);

  // Step 1: Quality-constrained model substitution OR 80/20 intelligent routing
  const ROUTABLE_COMPLEX_TASKS = new Set<CostFormSchema["taskType"]>([
    "code-generation",
    "rag",
    "agentic",
  ]);
  const shouldUseIntelligentRouting =
    ROUTABLE_COMPLEX_TASKS.has(workload.taskType) &&
    workload.qualityRequirement === "good-enough";

  let optimizedPricing = currentPricing;
  let modelSubstitutionSavingsRaw = 0;
  let intelligentRoutingSavingsRaw = 0;
  let routing: WorkloadRoutingPlan = {
    applied: false,
    routedSharePct: 0,
    retainedSharePct: 100,
    routedModelId: null,
    retainedModelId: currentPricing.modelId,
    reason:
      workload.qualityRequirement === "frontier"
        ? "Intelligent routing skipped: frontier quality requires 100% flagship execution."
        : "Full model substitution or current baseline applied based on task complexity.",
  };

  if (alternativeModels.length > 0) {
    const topAlternativeRaw = pricingRegistry.getModel(
      alternativeModels[0].modelId,
      alternativeModels[0].provider
    );
    const topAlternative = topAlternativeRaw
      ? resolvePricingForRequestLength(topAlternativeRaw, workload.averageInputTokens)
      : undefined;
    if (topAlternative) {
      const substitutedCostRaw = calculateMonthlyCost({
        monthlyInputTokens,
        monthlyOutputTokens,
        inputPricePerMillion: topAlternative.inputPricePerMillion,
        outputPricePerMillion: topAlternative.outputPricePerMillion,
      });
      if (substitutedCostRaw < baselineMonthlyCostRaw) {
        optimizedPricing = topAlternative;
        if (shouldUseIntelligentRouting) {
          const routedFraction = 0.8;
          const retainedFraction = 0.2;
          intelligentRoutingSavingsRaw =
            (baselineMonthlyCostRaw - substitutedCostRaw) * routedFraction;
          routing = {
            applied: true,
            routedSharePct: 80,
            retainedSharePct: 20,
            routedModelId: topAlternative.modelId,
            retainedModelId: currentPricing.modelId,
            reason: `Route 80% of ${workload.taskType} traffic to ${topAlternative.displayName} while retaining 20% complex/edge queries on ${currentPricing.displayName} to preserve good-enough accuracy.`,
          };
          recommendations.push(
            `Apply 80/20 intelligent routing: route 80% of ${workload.taskType} requests to ${topAlternative.displayName} (${topAlternative.tier}) and retain 20% complex queries on ${currentPricing.displayName}.`
          );
          void retainedFraction;
        } else {
          modelSubstitutionSavingsRaw = baselineMonthlyCostRaw - substitutedCostRaw;
          routing = {
            applied: false,
            routedSharePct: 100,
            retainedSharePct: 0,
            routedModelId: topAlternative.modelId,
            retainedModelId: currentPricing.modelId,
            reason: `Full substitution to ${topAlternative.displayName} satisfies ${workload.taskType} (${workload.qualityRequirement}) without split routing.`,
          };
          recommendations.push(
            `Switch from ${currentPricing.displayName} to ${topAlternative.displayName} (${topAlternative.tier}) for compatible ${workload.taskType} workloads.`
          );
        }
      }
    }
  } else if (workload.qualityRequirement === "frontier") {
    skippedReasons.push(
      "Model downgrade skipped: frontier quality requirement restricts alternatives to flagship tier."
    );
  } else {
    skippedReasons.push(
      `No cheaper verified alternative matches ${workload.taskType} at "${workload.qualityRequirement}" quality.`
    );
  }

  // Step 2: Non-overlapping Batch & Prompt Caching on weighted routed segments (or single model)
  const routedFraction = routing.applied ? routing.routedSharePct / 100 : 1;
  const retainedFraction = routing.applied ? routing.retainedSharePct / 100 : 0;

  const routedBatch = calculateBatchCost({
    monthlyInputTokens: monthlyInputTokens * routedFraction,
    monthlyOutputTokens: monthlyOutputTokens * routedFraction,
    batchEligibleRequests: workload.batchEligibleRequests,
    pricing: optimizedPricing,
  });
  const retainedBatch =
    retainedFraction > 0
      ? calculateBatchCost({
          monthlyInputTokens: monthlyInputTokens * retainedFraction,
          monthlyOutputTokens: monthlyOutputTokens * retainedFraction,
          batchEligibleRequests: workload.batchEligibleRequests,
          pricing: currentPricing,
        })
      : null;

  const batchApplied = routedBatch.applied || Boolean(retainedBatch?.applied);
  const batchProcessingSavingsRaw =
    routedBatch.savingsRaw + (retainedBatch?.savingsRaw ?? 0);

  if (batchApplied) {
    const partialSplitNote =
      routing.applied && (!routedBatch.applied || !retainedBatch?.applied)
        ? " (applied only to segments with verified batch pricing)"
        : "";
    recommendations.push(
      `Route ${workload.batchEligibleRequests}% of requests through batch processing${partialSplitNote}.`
    );
  } else if (routedBatch.skippedReason) {
    skippedReasons.push(routedBatch.skippedReason);
  }

  // Prevent double-counting: prompt caching applies only to the non-batch fraction
  // per segment when batch optimization applies to that segment.
  const routedNonBatchFraction = routedBatch.applied
    ? Math.max(0, 1 - workload.batchEligibleRequests / 100)
    : 1;
  const retainedNonBatchFraction = retainedBatch?.applied
    ? Math.max(0, 1 - workload.batchEligibleRequests / 100)
    : 1;

  const routedCaching = calculatePromptCachingCost({
    monthlyRequests: workload.monthlyRequests * routedFraction,
    averageInputTokens: workload.averageInputTokens,
    repeatedInputPrefix: workload.repeatedInputPrefix,
    pricing: optimizedPricing,
    requestFraction: routedNonBatchFraction,
  });
  const retainedCaching =
    retainedFraction > 0
      ? calculatePromptCachingCost({
          monthlyRequests: workload.monthlyRequests * retainedFraction,
          averageInputTokens: workload.averageInputTokens,
          repeatedInputPrefix: workload.repeatedInputPrefix,
          pricing: currentPricing,
          requestFraction: retainedNonBatchFraction,
        })
      : null;

  const cachingApplied = routedCaching.applied || Boolean(retainedCaching?.applied);
  const promptCachingSavingsRaw =
    routedCaching.savingsRaw + (retainedCaching?.savingsRaw ?? 0);

  if (cachingApplied) {
    const prefixTokens =
      routedCaching.applied
        ? routedCaching.prefixTokensPerRequest
        : (retainedCaching?.prefixTokensPerRequest ?? 0);
    const batchExclusionNote =
      batchApplied && optimizedPricing.batchAndCachingCombinable === false
        ? " on the non-batch fraction only (provider prohibits combining batch and caching on the same requests)"
        : "";
    recommendations.push(
      `Enable prompt caching on ${workload.repeatedInputPrefix}% repeated prefix (${prefixTokens.toLocaleString()} tokens/req at 50% assumed hit rate${batchExclusionNote}).`
    );
  } else if (routedCaching.skippedReason) {
    skippedReasons.push(routedCaching.skippedReason);
  }

  const optimizedMonthlyCostBeforeMeterlineRaw = Math.max(
    0,
    baselineMonthlyCostRaw -
      modelSubstitutionSavingsRaw -
      intelligentRoutingSavingsRaw -
      promptCachingSavingsRaw -
      batchProcessingSavingsRaw
  );

  const meterlineDiscountMonthlyRaw =
    optimizedMonthlyCostBeforeMeterlineRaw * METERLINE_COMMITTED_DISCOUNT_RATE;
  const optimizedMonthlyCostRaw = Math.max(
    0,
    optimizedMonthlyCostBeforeMeterlineRaw - meterlineDiscountMonthlyRaw
  );

  const baselineAnnualCost = roundToCents(baselineMonthlyCostRaw * 12);
  const optimizedAnnualCost = roundToCents(optimizedMonthlyCostRaw * 12);

  const reconciled = reconcileMonthlySummary({
    baselineRaw: baselineMonthlyCostRaw,
    modelSubRaw: modelSubstitutionSavingsRaw,
    routingRaw: intelligentRoutingSavingsRaw,
    cachingRaw: promptCachingSavingsRaw,
    batchRaw: batchProcessingSavingsRaw,
    beforeMeterlineRaw: optimizedMonthlyCostBeforeMeterlineRaw,
    optimizedRaw: optimizedMonthlyCostRaw,
  });

  const totalMonthlySavingsRaw = baselineMonthlyCostRaw - optimizedMonthlyCostRaw;
  const savingsPercentageRaw =
    baselineMonthlyCostRaw > 0
      ? (totalMonthlySavingsRaw / baselineMonthlyCostRaw) * 100
      : 0;

  return {
    workloadIndex,
    workload,
    currentPricing,
    optimizedPricing,
    routing,
    monthlyInputTokens,
    monthlyOutputTokens,
    baselineMonthlyCostRaw,
    baselineMonthlyCost: reconciled.baselineMonthlyCost,
    baselineAnnualCost,
    optimizedMonthlyCostBeforeMeterlineRaw,
    optimizedMonthlyCostBeforeMeterline: reconciled.optimizedMonthlyCostBeforeMeterline,
    meterlineDiscountMonthlyRaw,
    meterlineDiscountMonthly: reconciled.meterlineDiscountMonthly,
    optimizedMonthlyCostRaw,
    optimizedMonthlyCost: reconciled.optimizedMonthlyCost,
    optimizedAnnualCost,
    monthlySavingsBeforeMeterline: reconciled.monthlySavingsBeforeMeterline,
    monthlySavings: reconciled.monthlySavings,
    annualSavings: roundToCents(totalMonthlySavingsRaw * 12),
    savingsPercentage: roundToCents(savingsPercentageRaw),
    breakdownRaw: {
      modelSubstitution: modelSubstitutionSavingsRaw,
      intelligentRouting: intelligentRoutingSavingsRaw,
      promptCaching: promptCachingSavingsRaw,
      batchProcessing: batchProcessingSavingsRaw,
      meterlineDiscount: meterlineDiscountMonthlyRaw,
    },
    breakdown: reconciled.breakdown,
    recommendations,
    skippedReasons,
    alternativeModels,
  };
}

export function optimizePortfolio(
  workloads: CostFormSchema[]
): PortfolioOptimizationResult {
  if (workloads.length === 0) {
    throw new Error("Add at least one valid workload before calculating savings.");
  }

  const workloadResults = workloads.map((workload, idx) =>
    optimizeWorkload(workload, idx)
  );

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let baselineRaw = 0;
  let modelSubRaw = 0;
  let routingRaw = 0;
  let cachingRaw = 0;
  let batchRaw = 0;
  let beforeMeterlineRaw = 0;
  let optimizedRaw = 0;

  const sourceMap = new Map<string, PricingSourceSummary>();
  const skippedSet = new Set<string>();
  const alternativeMap = new Map<string, ModelRecommendationItem>();

  for (const res of workloadResults) {
    totalInputTokens += res.monthlyInputTokens;
    totalOutputTokens += res.monthlyOutputTokens;
    baselineRaw += res.baselineMonthlyCostRaw;
    modelSubRaw += res.breakdownRaw.modelSubstitution;
    routingRaw += res.breakdownRaw.intelligentRouting;
    cachingRaw += res.breakdownRaw.promptCaching;
    batchRaw += res.breakdownRaw.batchProcessing;
    beforeMeterlineRaw += res.optimizedMonthlyCostBeforeMeterlineRaw;
    optimizedRaw += res.optimizedMonthlyCostRaw;

    for (const pricing of [res.currentPricing, res.optimizedPricing]) {
      if (!sourceMap.has(pricing.modelId)) {
        sourceMap.set(pricing.modelId, {
          provider: pricing.provider,
          modelId: pricing.modelId,
          displayName: pricing.displayName,
          sourceUrl: pricing.sourceUrl,
          verificationDate: pricing.verificationDate,
          verificationStatus: pricing.verificationStatus,
        });
      }
    }

    for (const alt of res.alternativeModels) {
      if (!alternativeMap.has(alt.modelId)) {
        alternativeMap.set(alt.modelId, alt);
      }
    }

    for (const reason of res.skippedReasons) {
      skippedSet.add(`Workload #${res.workloadIndex + 1}: ${reason}`);
    }
  }

  const monthlySavingsRaw = baselineRaw - optimizedRaw;
  const savingsPctRaw = baselineRaw > 0 ? (monthlySavingsRaw / baselineRaw) * 100 : 0;

  const reconciled = reconcileMonthlySummary({
    baselineRaw,
    modelSubRaw,
    routingRaw,
    cachingRaw,
    batchRaw,
    beforeMeterlineRaw,
    optimizedRaw,
  });

  const assumptions = [
    "Intermediate calculations preserve full floating-point precision; displayed monthly savings use largest-remainder cent reconciliation so attribution rows equal total savings.",
    "Intelligent routing applies an 80/20 split to complex tasks (code generation, RAG, agentic) at good-enough quality: 80% routed to the top cheaper alternative, 20% retained on the baseline model.",
    "Prompt caching follows provider-specific rules: minimum prefix threshold per model (4,096 tokens on active Gemini models, 1,024 tokens on OpenAI/Anthropic/DeepSeek/Groq, 64 tokens on Mistral Large 4), Anthropic 5m cache-write overhead (1.25x), zero extra storage fees unless explicit TTL applies, and a default 50% hit assumption.",
    "Long-context tiered pricing (e.g., >272K input tokens on OpenAI GPT-6 models and >100K input tokens on Claude Haiku 5.5) automatically switches to documented long-context rates.",
    "Batch optimization applies only when verified batch input and output pricing exist in the registry, and caching applies solely to non-batch requests so discounts are never double-counted or illegally combined.",
    "Assumed Meterline 20% committed-capacity discount is an illustrative modeled business assumption displayed separately from verified provider rates.",
  ];

  return {
    workloadCount: workloadResults.length,
    totalMonthlyInputTokens: totalInputTokens,
    totalMonthlyOutputTokens: totalOutputTokens,
    currentMonthlyCost: reconciled.baselineMonthlyCost,
    currentAnnualCost: roundToCents(baselineRaw * 12),
    optimizedMonthlyCostBeforeMeterline: reconciled.optimizedMonthlyCostBeforeMeterline,
    meterlineDiscountAmount: reconciled.meterlineDiscountMonthly,
    optimizedMonthlyCost: reconciled.optimizedMonthlyCost,
    optimizedAnnualCost: roundToCents(optimizedRaw * 12),
    monthlySavingsBeforeMeterline: reconciled.monthlySavingsBeforeMeterline,
    monthlySavings: reconciled.monthlySavings,
    annualSavings: roundToCents(monthlySavingsRaw * 12),
    savingsPercentage: roundToCents(savingsPctRaw),
    breakdown: reconciled.breakdown,
    workloads: workloadResults,
    alternativeModels: Array.from(alternativeMap.values()).slice(0, 3),
    pricingSources: Array.from(sourceMap.values()),
    assumptions,
    skippedReasons: Array.from(skippedSet),
  };
}
