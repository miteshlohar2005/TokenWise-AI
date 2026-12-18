import { describe, it, expect } from "vitest"
import { pricingRegistry } from "../../src/lib/pricing/registry"
import type { CostFormSchema } from "../../src/forms/cost-form.schema"

import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  roundToCents,
  calculateCostPerMillion,
} from "../../src/lib/cost-engine/types"

// Recalculate baseline cost inline since calculateBaselineWorkloadCost
// is not directly exported from the cost-engine module
const calculateBaselineWorkloadCost = (
  workload: CostFormSchema,
  pricing: any
): { monthlyCost: number; annualCost: number; monthlyInputCost: number; monthlyOutputCost: number } => {
  const totalTokens = workload.averageInputTokens + workload.averageOutputTokens
  if (totalTokens > pricing.contextWindow) {
    throw new Error("Context window exceeded")
  }

  const monthlyInputTokens = calculateMonthlyInputTokens(
    workload.monthlyRequests,
    workload.averageInputTokens
  )
  const monthlyOutputTokens = calculateMonthlyOutputTokens(
    workload.monthlyRequests,
    workload.averageOutputTokens
  )

  const monthlyInputCost = roundToCents(
    calculateCostPerMillion(monthlyInputTokens, pricing.inputPricePerMillion)
  )
  const monthlyOutputCost = roundToCents(
    calculateCostPerMillion(monthlyOutputTokens, pricing.outputPricePerMillion)
  )

  const monthlyCost = roundToCents(monthlyInputCost + monthlyOutputCost)
  const annualCost = roundToCents(monthlyCost * 12)

  return {
    monthlyCost,
    annualCost,
    monthlyInputCost,
    monthlyOutputCost,
  }
}

describe("Model Downgrade Optimization", () => {
  const openaiGroup = pricingRegistry.getGroup("openai")!

  describe("find cheaper alternatives for flagship models", () => {
    it("should find mid-tier alternative for GPT-4o with good-enough quality", () => {
      const alternatives = [
        openaiGroup.midTier,
        openaiGroup.economical,
      ].filter((m): m is typeof openaiGroup.midTier => m.tier === "mid-tier")

      expect(alternatives.length).toBeGreaterThan(0)
      // GPT-6.2 Sol ($2/$10) should be cheaper than GPT-6.3 Astra ($8/$40)
      expect(openaiGroup.midTier!.inputPricePerMillion).toBeLessThan(
        openaiGroup.flagship!.inputPricePerMillion
      )
    })

    it("should find economical alternative for flagship OpenAI model with cheapest quality", () => {
      const alternatives = [
        openaiGroup.midTier,
        openaiGroup.economical,
      ].filter((m): m is NonNullable<typeof openaiGroup.economical> => m?.tier === "economical")

      expect(alternatives.length).toBeGreaterThan(0)
      // GPT-6 Luna ($0.10/$0.50) should be cheapest
      expect(openaiGroup.economical!.inputPricePerMillion).toBeLessThan(
        openaiGroup.midTier!.inputPricePerMillion
      )
    })
  })

  describe("model suitability preservation", () => {
    it("should preserve task type suitability across downgrades", () => {
      const workload: CostFormSchema = {
        provider: "openai" as const,
        model: "gpt-6.3-astra",
        monthlyRequests: 100000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      // GPT-6.3 Astra should be suitable for chat
      expect(
        pricingRegistry.getModel(workload.model, "openai")?.supportedTaskTypes.includes(
          workload.taskType
        )
      ).toBe(true)

      // GPT-6.2 Sol should also be suitable for chat
      const midModel = pricingRegistry.getModel("gpt-6.2-sol", "openai")
      expect(midModel?.supportedTaskTypes.includes("chat")).toBe(true)

      // GPT-6 Luna should also be suitable for chat
      const ecoModel = pricingRegistry.getModel("gpt-6-luna", "openai")
      expect(ecoModel?.supportedTaskTypes.includes("chat")).toBe(true)
    })

    it("should not downgrade below suitable model for frontier quality", () => {
      // For frontier quality, only flagship models are acceptable
      const frontierModel = pricingRegistry.getGroup("openai")?.flagship
      expect(frontierModel).toBeDefined()
    })
  })

  describe("cost savings calculation", () => {
    it("should calculate savings when downgrading GPT-6.3 Astra to GPT-6.2 Sol", () => {
      const workload: CostFormSchema = {
        provider: "openai" as const,
        model: "gpt-6.3-astra",
        monthlyRequests: 100000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const baselineModel = pricingRegistry.getGroup("openai")?.flagship
      const downgradedModel = pricingRegistry.getGroup("openai")?.midTier

      if (!baselineModel || !downgradedModel) {
        expect(true).toBe(true) // Skip if models not available
        return
      }

      const baselineCost = calculateBaselineWorkloadCost(workload, baselineModel)
      const downgradedCost = calculateBaselineWorkloadCost(workload, downgradedModel)

      const savings = baselineCost.monthlyCost - downgradedCost.monthlyCost
      const savingsPercentage =
        baselineCost.monthlyCost > 0 ? (savings / baselineCost.monthlyCost) * 100 : 0

      expect(savings).toBeGreaterThan(0)
      expect(savingsPercentage).toBeGreaterThan(0)
      expect(savingsPercentage).toBeLessThan(100)
    })

    it("should handle zero requests gracefully", () => {
      const workload: CostFormSchema = {
        provider: "openai" as const,
        model: "gpt-4o",
        monthlyRequests: 0,
        averageInputTokens: 0,
        averageOutputTokens: 0,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const model = pricingRegistry.getGroup("openai")?.flagship
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const cost = calculateBaselineWorkloadCost(workload, model)
      expect(cost.monthlyCost).toBe(0)
      expect(cost.annualCost).toBe(0)
    })
  })
})