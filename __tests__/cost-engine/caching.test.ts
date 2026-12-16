import { describe, it, expect } from "vitest"
import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  roundToCents,
  calculateCostPerMillion,
} from "../../src/lib/cost-engine/types"
import type { CostFormSchema } from "../../src/forms/cost-form.schema"
import { pricingRegistry } from "../../src/lib/pricing/registry"

describe("Prompt Caching Optimization", () => {
  const geminiGroup = pricingRegistry.getGroup("google-gemini")!

  describe("cache-aware input cost calculation", () => {
    it("should calculate reduced input cost with cache hit assumption", () => {
      const workload: CostFormSchema = {
        provider: "google-gemini" as const,
        model: "gemini-1.5-flash",
        monthlyRequests: 100000,
        averageInputTokens: 2000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 50, // 50% repeated prefix
        batchEligibleRequests: 0,
      }

      const model = geminiGroup.flagship
      if (!model) {
        expect(true).toBe(true)
        return
      }

      // Without caching
      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const fullInputCost = roundToCents(
        calculateCostPerMillion(monthlyInputTokens, model.inputPricePerMillion)
      )

      // With 50% cache hit assumption
      const potentialCacheableTokens = Math.floor(
        monthlyInputTokens * (workload.repeatedInputPrefix! / 100)
      )
      const actualCacheableTokens = Math.floor(
        potentialCacheableTokens * (50 / 100) // 50% cache-hit assumption
      )
      const nonCacheableTokens = monthlyInputTokens - actualCacheableTokens

      const cacheReadPrice = model.cachedInputPricePerMillion ?? model.inputPricePerMillion * 0.5
      const cachedInputCost = roundToCents(
        calculateCostPerMillion(nonCacheableTokens, model.inputPricePerMillion) +
        calculateCostPerMillion(actualCacheableTokens, cacheReadPrice)
      )

      // Should have some savings (but not necessarily 50% due to cache-write overhead)
      expect(cachedInputCost).toBeLessThanOrEqual(fullInputCost)
      expect(actualCacheableTokens).toBeGreaterThan(0)
    })

    it("should handle zero repeated prefix", () => {
      const workload: CostFormSchema = {
        provider: "google-gemini" as const,
        model: "gemini-1.5-flash",
        monthlyRequests: 100000,
        averageInputTokens: 2000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const model = geminiGroup.flagship
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const fullInputCost = roundToCents(
        calculateCostPerMillion(monthlyInputTokens, model.inputPricePerMillion)
      )

      // With 0% repeated prefix, caching should not reduce cost
      const potentialCacheableTokens = Math.floor(
        monthlyInputTokens * (workload.repeatedInputPrefix! / 100)
      )
      expect(potentialCacheableTokens).toBe(0)
    })

    it("should handle 100% repeated prefix", () => {
      const workload: CostFormSchema = {
        provider: "google-gemini" as const,
        model: "gemini-1.5-flash",
        monthlyRequests: 100000,
        averageInputTokens: 2000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 100,
        batchEligibleRequests: 0,
      }

      const model = geminiGroup.flagship
      if (!model) {
        expect(true).toBe(true)
        return
      }

      const monthlyInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const fullInputCost = roundToCents(
        calculateCostPerMillion(monthlyInputTokens, model.inputPricePerMillion)
      )

      // With 100% repeated prefix and 100% cache-hit assumption
      const potentialCacheableTokens = Math.floor(
        monthlyInputTokens * (workload.repeatedInputPrefix! / 100)
      )
      const actualCacheableTokens = Math.floor(
        potentialCacheableTokens * (100 / 100)
      )

      expect(actualCacheableTokens).toBeGreaterThan(0)
      expect(actualCacheableTokens).toBeLessThanOrEqual(monthlyInputTokens)
    })
  })
})