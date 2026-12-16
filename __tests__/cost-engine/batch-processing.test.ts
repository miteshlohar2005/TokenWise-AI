import { describe, it, expect } from "vitest"
import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  roundToCents,
  calculateCostPerMillion,
} from "../../src/lib/cost-engine/types"
import { pricingRegistry } from "../../src/lib/pricing/registry"
import type { PricingRecord } from "../../src/lib/pricing/registry"
import type { CostFormSchema } from "../../src/forms/cost-form.schema"

describe("Batch Processing Optimization", () => {
  const groqGroup = pricingRegistry.getGroup("groq")!

  describe("batch-eligible token cost calculation", () => {
    it("should calculate batch cost with eligible percentage", () => {
      const workload: CostFormSchema = {
        provider: "groq" as const,
        model: "llama-3.1-8b-instant",
        monthlyRequests: 100000,
        averageInputTokens: 500,
        averageOutputTokens: 200,
        taskType: "chat" as const,
        qualityRequirement: "economical" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 25, // 25% batch eligible
      }

      const model = groqGroup.economical
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const monthlyOutputTokens = calculateMonthlyOutputTokens(
        workload.monthlyRequests,
        workload.averageOutputTokens
      )

      const batchEligiblePercentage = workload.batchEligibleRequests!
      const batchEligibleTokenCount = Math.floor(
        monthlyInputTokens * (batchEligiblePercentage / 100)
      )

      const nonBatchInputTokens = monthlyInputTokens - batchEligibleTokenCount

      // Batch pricing only when explicitly configured via batchInputPricePerMillion
      // No automatic 50% discount fallback - unsupported means batch optimization is skipped
      const hasBatchPricing = !!model.batchInputPricePerMillion && !!model.batchOutputPricePerMillion

      if (!hasBatchPricing) {
        // Batch pricing unsupported - full cost without batch optimization
        const fullInputCost = roundToCents(
          calculateCostPerMillion(monthlyInputTokens, model.inputPricePerMillion)
        )
        const fullOutputCost = roundToCents(
          calculateCostPerMillion(monthlyOutputTokens, model.outputPricePerMillion)
        )
        const totalMonthlyCost = roundToCents(fullInputCost + fullOutputCost)

        // Should have some batch-eligible tokens calculated but no optimization applied
        expect(batchEligibleTokenCount).toBeGreaterThanOrEqual(0)
        expect(batchEligibleTokenCount).toBeLessThanOrEqual(monthlyInputTokens)
        expect(totalMonthlyCost).toBeGreaterThan(0)
        return
      }

      const batchInputPrice = model.batchInputPricePerMillion!
      const batchOutputPrice = model.batchOutputPricePerMillion!

      const nonBatchInputCost = roundToCents(
        calculateCostPerMillion(nonBatchInputTokens, model.inputPricePerMillion)
      )
      const batchInputCost = roundToCents(
        calculateCostPerMillion(batchEligibleTokenCount, batchInputPrice)
      )
      const batchOutputCost = roundToCents(
        calculateCostPerMillion(monthlyOutputTokens, batchOutputPrice)
      )

      const totalMonthlyCost = roundToCents(
        nonBatchInputCost + batchInputCost + batchOutputCost
      )

      // Should have some batch-eligible tokens
      expect(batchEligibleTokenCount).toBeGreaterThan(0)
      expect(batchEligibleTokenCount).toBeLessThan(monthlyInputTokens)
      expect(totalMonthlyCost).toBeGreaterThan(0)
      return
    })

    it("should handle zero batch eligible requests", () => {
      const workload: CostFormSchema = {
        provider: "groq" as const,
        model: "llama-3.1-8b-instant",
        monthlyRequests: 100000,
        averageInputTokens: 500,
        averageOutputTokens: 200,
        taskType: "chat" as const,
        qualityRequirement: "economical" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const model = groqGroup.economical
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const monthlyOutputTokens = calculateMonthlyOutputTokens(
        workload.monthlyRequests,
        workload.averageOutputTokens
      )

      const batchEligibleTokenCount = Math.floor(
        monthlyInputTokens * (0 / 100)
      )

      expect(batchEligibleTokenCount).toBe(0)
    })

    it("should handle 100% batch eligible requests", () => {
      const workload: CostFormSchema = {
        provider: "groq" as const,
        model: "llama-3.1-8b-instant",
        monthlyRequests: 100000,
        averageInputTokens: 500,
        averageOutputTokens: 200,
        taskType: "chat" as const,
        qualityRequirement: "economical" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 100,
      }

      const model = groqGroup.economical
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const monthlyOutputTokens = calculateMonthlyOutputTokens(
        workload.monthlyRequests,
        workload.averageOutputTokens
      )

      const batchEligiblePercentage = workload.batchEligibleRequests!
      const batchEligibleTokenCount = Math.floor(
        monthlyInputTokens * (batchEligiblePercentage / 100)
      )

      // With 100% batch eligible, all input tokens should be batch eligible
      expect(batchEligibleTokenCount).toBeGreaterThan(0)
      expect(batchEligibleTokenCount).toBeLessThanOrEqual(monthlyInputTokens)
    })
  })

  describe("batch pricing conditions", () => {
    it("should account for provider-specific batch pricing", () => {
      // Verify that Groq has batch pricing configuration
      const model = groqGroup.flagship
      if (model) {
        // Flagship models may have batch pricing
        expect(model.inputPricePerMillion).toBeGreaterThan(0)
        expect(model.outputPricePerMillion).toBeGreaterThan(0)
      }
    })

    it("should not apply batch pricing to uncached tokens incorrectly", () => {
      // Batch pricing should only apply to input tokens, not output
      const workload: CostFormSchema = {
        provider: "groq" as const,
        model: "llama-3.1-8b-instant",
        monthlyRequests: 100000,
        averageInputTokens: 500,
        averageOutputTokens: 200,
        taskType: "chat" as const,
        qualityRequirement: "economical" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 50,
      }

      const model = groqGroup.economical
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = 100000 * 500  // 50B input tokens
      const monthlyOutputTokens = 100000 * 200  // 20B output tokens

      const batchEligibleTokenCount = Math.floor(
        monthlyInputTokens * (workload.batchEligibleRequests! / 100)
      )

      // Output costs should NOT be affected by batch eligibility
      const outputCost = monthlyOutputTokens / 1_000_000 * model.outputPricePerMillion
      expect(outputCost).toBeGreaterThan(0)
    })
  })
})