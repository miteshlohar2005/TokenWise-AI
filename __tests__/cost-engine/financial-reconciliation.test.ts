import { describe, it, expect } from "vitest"
import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
  calculateCostPerMillion,
  calculateMonthlyCost,
  calculateAnnualCost,
  roundToCents,
  isModelSuitableForTask,
  willContextWindowBeExceeded,
} from "../../src/lib/cost-engine/types"
import { allocateCentsExactly } from "../../src/lib/cost-engine/optimizer"
import type { PricingRecord } from "../../src/lib/pricing/registry"

describe("Financial Reconciliation", () => {
  describe("allocateCentsExactly", () => {
    it("should allocate cents exactly when raw amounts sum to target", () => {
      // rawAmounts are in dollars; function multiplies by 100 internally to get cents
      // $5 + $3 = $8 = 800 cents total
      const result = allocateCentsExactly([5, 3], 800)
      // 500 + 300 = 800, so no remainder to distribute
      expect(result).toEqual([500, 300])
    })

    it("should distribute remainder when raw amounts don't exactly sum", () => {
      // raw $5 (500 cents) + raw $3 (300 cents) = 800 cents baseline
      // target 850 cents, so 50 cents remainder to distribute
      const result = allocateCentsExactly([5, 3], 850)
      // Should distribute the 50 cent remainder using largest remainder method
      expect(result[0] + result[1]).toBe(850)
      expect(result[0]).toBeGreaterThanOrEqual(500)
      expect(result[1]).toBeGreaterThanOrEqual(300)
    })

    it("should handle single item allocation", () => {
      const result = allocateCentsExactly([8], 800)
      expect(result).toEqual([800])
    })

    it("should handle zero target", () => {
      const result = allocateCentsExactly([5, 3], 0)
      expect(result).toEqual([0, 0])
    })
  })

  describe("roundToCents", () => {
    it("should round to 2 decimal places", () => {
      expect(roundToCents(12.345)).toBe(12.35)
      expect(roundToCents(12.344)).toBe(12.34)
      expect(roundToCents(100)).toBe(100.0)
      expect(roundToCents(0.001)).toBe(0.0)
    })

    it("should handle negative values", () => {
      expect(roundToCents(-1.234)).toBe(-1.23)
    })
  })

  describe("cost calculation types", () => {
    describe("calculateMonthlyInputTokens", () => {
      it("should calculate monthly input tokens correctly", () => {
        const result = calculateMonthlyInputTokens(1000, 500)
        expect(result).toBe(500000)
      })

      it("should handle zero monthly requests", () => {
        const result = calculateMonthlyInputTokens(0, 500)
        expect(result).toBe(0)
      })

      it("should handle zero input tokens", () => {
        const result = calculateMonthlyInputTokens(1000, 0)
        expect(result).toBe(0)
      })
    })

    describe("calculateMonthlyOutputTokens", () => {
      it("should calculate monthly output tokens correctly", () => {
        const result = calculateMonthlyOutputTokens(1000, 200)
        expect(result).toBe(200000)
      })

      it("should handle zero monthly requests", () => {
        const result = calculateMonthlyOutputTokens(0, 200)
        expect(result).toBe(0)
      })
    })

    describe("calculateCostPerMillion", () => {
      it("should calculate input cost per million tokens", () => {
        const result = calculateCostPerMillion(1_000_000, 5.0)
        expect(result).toBe(5.0)
      })

      it("should calculate cost for half million tokens", () => {
        const result = calculateCostPerMillion(500_000, 5.0)
        expect(result).toBe(2.5)
      })

      it("should calculate cost for 2 million tokens", () => {
        const result = calculateCostPerMillion(2_000_000, 5.0)
        expect(result).toBe(10.0)
      })
    })

    describe("calculateMonthlyCost", () => {
      it("should calculate monthly cost with input and output tokens", () => {
        const result = calculateMonthlyCost({
          monthlyInputTokens: 1_000_000,
          monthlyOutputTokens: 500_000,
          inputPricePerMillion: 5.0,
          outputPricePerMillion: 15.0,
        })
        // Input: 1M * $5/M = $5, Output: 0.5M * $15/M = $7.5, Total: $12.5
        expect(result).toBe(12.5)
      })

      it("should calculate monthly cost with zero output tokens", () => {
        const result = calculateMonthlyCost({
          monthlyInputTokens: 1_000_000,
          monthlyOutputTokens: 0,
          inputPricePerMillion: 5.0,
          outputPricePerMillion: 15.0,
        })
        expect(result).toBe(5.0)
      })

      it("should calculate monthly cost with zero input tokens", () => {
        const result = calculateMonthlyCost({
          monthlyInputTokens: 0,
          monthlyOutputTokens: 500_000,
          inputPricePerMillion: 5.0,
          outputPricePerMillion: 15.0,
        })
        expect(result).toBe(7.5)
      })
    })

    describe("calculateAnnualCost", () => {
      it("should calculate annual cost as 12x monthly", () => {
        const result = calculateAnnualCost(10.0)
        expect(result).toBe(120.0)
      })

      it("should calculate annual cost for zero monthly", () => {
        const result = calculateAnnualCost(0)
        expect(result).toBe(0)
      })
    })
  })

  describe("isModelSuitableForTask", () => {
    it("should return true for suitable model/task combination", () => {
      const pricing: PricingRecord = {
        modelId: "gpt-4o",
        displayName: "GPT-4o",
        provider: "openai",
        tier: "flagship",
        inputPricePerMillion: 5.0,
        outputPricePerMillion: 15.0,
        contextWindow: 128000,
        supportedTaskTypes: ["chat", "code-generation"],
        pricingConditions: [],
        sourceUrl: "https://openai.com/api/pricing/",
        verificationDate: "2026-06-15",
        verificationStatus: "verified",
        currency: "USD",
        pricingVersion: "2024-05-13",
      }
      expect(isModelSuitableForTask(pricing, "chat")).toBe(true)
      expect(isModelSuitableForTask(pricing, "code-generation")).toBe(true)
    })

    it("should return false for unsuitable model/task combination", () => {
      const pricing: PricingRecord = {
        modelId: "gpt-4o",
        displayName: "GPT-4o",
        provider: "openai",
        tier: "flagship",
        inputPricePerMillion: 5.0,
        outputPricePerMillion: 15.0,
        contextWindow: 128000,
        supportedTaskTypes: ["chat"],
        pricingConditions: [],
        sourceUrl: "https://openai.com/api/pricing/",
        verificationDate: "2026-06-15",
        verificationStatus: "verified",
        currency: "USD",
        pricingVersion: "2024-05-13",
      }
      expect(isModelSuitableForTask(pricing, "summarisation")).toBe(false)
      expect(isModelSuitableForTask(pricing, "classification")).toBe(false)
    })
  })

  describe("context window validation", () => {
    it("should return true when tokens exceed context window", () => {
      expect(willContextWindowBeExceeded(60000, 70000, 128000)).toBe(true)
    })

    it("should return false when tokens within context window", () => {
      expect(willContextWindowBeExceeded(50000, 60000, 128000)).toBe(false)
    })

    it("should return true when slightly over context window", () => {
      expect(willContextWindowBeExceeded(64001, 64000, 128000)).toBe(true)
    })

    it("should return false when exactly at context window limit", () => {
      // 64000 + 64000 = 128000, which is not > 128000
      expect(willContextWindowBeExceeded(64000, 64000, 128000)).toBe(false)
    })
  })
})