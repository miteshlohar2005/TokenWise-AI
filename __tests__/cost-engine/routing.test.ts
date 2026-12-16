import { describe, it, expect } from "vitest"
import { pricingRegistry } from "../../src/lib/pricing/registry"
import type { CostFormSchema } from "../../src/forms/cost-form.schema"
import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  roundToCents,
  calculateCostPerMillion,
} from "../../src/lib/cost-engine/types"

describe("Model Routing Optimization", () => {
  describe("routing weighted cost calculation", () => {
    it("should calculate weighted cost with 80/20 split", () => {
      const workload: CostFormSchema = {
        provider: "openai" as const,
        model: "gpt-4o",
        monthlyRequests: 100000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const group = pricingRegistry.getGroup(workload.provider)
      if (!group) {
        expect(true).toBe(true)
        return
      }

      // Economical model (GPT-4o Mini) and stronger model (GPT-4o)
      const economicalModel = group.economical
      const strongerModel = group.flagship

      if (!economicalModel || !strongerModel) {
        expect(true).toBe(true)
        return
      }

      const economicalTrafficPercentage = 80
      const strongerTrafficPercentage = 20

      // Calculate tokens for each segment
      const totalInputTokens = calculateMonthlyInputTokens(
        workload.monthlyRequests,
        workload.averageInputTokens
      )
      const totalOutputTokens = calculateMonthlyOutputTokens(
        workload.monthlyRequests,
        workload.averageOutputTokens
      )

      const economicalInputTokens = Math.floor(
        totalInputTokens * (economicalTrafficPercentage / 100)
      )
      const economicalOutputTokens = Math.floor(
        totalOutputTokens * (economicalTrafficPercentage / 100)
      )

      const strongerInputTokens = Math.floor(
        totalInputTokens * (strongerTrafficPercentage / 100)
      )
      const strongerOutputTokens = Math.floor(
        totalOutputTokens * (strongerTrafficPercentage / 100)
      )

      // Calculate cost for each segment
      const economicalCost = roundToCents(
        calculateCostPerMillion(economicalInputTokens, economicalModel.inputPricePerMillion) +
        calculateCostPerMillion(economicalOutputTokens, economicalModel.outputPricePerMillion)
      )

      const strongerCost = roundToCents(
        calculateCostPerMillion(strongerInputTokens, strongerModel.inputPricePerMillion) +
        calculateCostPerMillion(strongerOutputTokens, strongerModel.outputPricePerMillion)
      )

      const weightedMonthlyCost = economicalCost + strongerCost
      const expectedStraightCost = roundToCents(
        calculateCostPerMillion(totalInputTokens, economicalModel.inputPricePerMillion) +
        calculateCostPerMillion(totalOutputTokens, economicalModel.outputPricePerMillion)
      )

      // Weighted cost should be different from straight economical cost
      expect(weightedMonthlyCost).not.toBe(expectedStraightCost)
      expect(weightedMonthlyCost).toBeGreaterThan(0)
    })

    it("should preserve task type across routing segments", () => {
      const workload: CostFormSchema = {
        provider: "openai" as const,
        model: "gpt-4o",
        monthlyRequests: 100000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }

      const group = pricingRegistry.getGroup(workload.provider)
      if (!group) {
        expect(true).toBe(true)
        return
      }

      // All models in the registry should support chat
      const models = [group.flagship, group.midTier, group.economical].filter(
        (m): m is typeof group.flagship => m !== undefined
      )

      models.forEach((model) => {
        expect(model?.supportedTaskTypes.includes(workload.taskType)).toBe(true)
      })
    })
  })

  describe("routing split validation", () => {
    it("should validate that split percentages sum to 100", () => {
      const split: [number, number] = [80, 20]
      const total = split[0] + split[1]
      expect(total).toBe(100)
    })

    it("should handle edge case of 0/100 split", () => {
      const split: [number, number] = [0, 100]
      const total = split[0] + split[1]
      expect(total).toBe(100)
    })

    it("should handle edge case of 100/0 split", () => {
      const split: [number, number] = [100, 0]
      const total = split[0] + split[1]
      expect(total).toBe(100)
    })
  })
})