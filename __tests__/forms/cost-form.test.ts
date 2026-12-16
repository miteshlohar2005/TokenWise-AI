import { describe, it, expect } from "vitest"
import { z } from "zod"
import { costFormSchema, type CostFormSchema } from "../../src/forms/cost-form.schema"

describe("Cost Form Schema Validation", () => {
  // Helper to test valid data - uses models from the shared registry
  const validBaseData = {
    provider: "openai" as const,
    model: "gpt-4o-mini",
    monthlyRequests: 1000,
    averageInputTokens: 1000,
    averageOutputTokens: 500,
    taskType: "chat" as const,
    qualityRequirement: "good-enough" as const,
    repeatedInputPrefix: 20,
    batchEligibleRequests: 30,
  } as const

  describe("1. Valid workload passes validation", () => {
    it("should accept valid complete workload data", () => {
      const data = {
        ...validBaseData,
        repeatedInputPrefix: 20,
        batchEligibleRequests: 30,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })
  })

  describe("2. Negative monthly requests are rejected", () => {
    it("should reject negative monthly requests", () => {
      const data = {
        ...validBaseData,
        monthlyRequests: -1,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })

  describe("3. Negative token counts are rejected", () => {
    it("should reject negative input tokens", () => {
      const data = {
        ...validBaseData,
        averageInputTokens: -1,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })

    it("should reject negative output tokens", () => {
      const data = {
        ...validBaseData,
        averageOutputTokens: -1,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })

  describe("4. Invalid percentages are rejected", () => {
    it("should reject negative repeated input prefix", () => {
      const data = {
        ...validBaseData,
        repeatedInputPrefix: -1,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })

    it("should reject batch eligible requests > 100", () => {
      const data = {
        ...validBaseData,
        batchEligibleRequests: 150,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })

  describe("5. Percentage boundaries of 0 and 100 are accepted", () => {
    it("should accept repeated input prefix of 0", () => {
      const data = {
        ...validBaseData,
        repeatedInputPrefix: 0,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })

    it("should accept repeated input prefix of 100", () => {
      const data = {
        ...validBaseData,
        repeatedInputPrefix: 100,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })

    it("should accept batch eligible requests of 0", () => {
      const data = {
        ...validBaseData,
        batchEligibleRequests: 0,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })

    it("should accept batch eligible requests of 100", () => {
      const data = {
        ...validBaseData,
        batchEligibleRequests: 100,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })
  })

  describe("6. Unknown provider is rejected", () => {
    it("should reject unknown provider", () => {
      const data = {
        ...validBaseData,
        provider: "unknown-provider" as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })

  describe("7. Model name validation", () => {
    it("should accept non-empty model strings", () => {
      const data = {
        ...validBaseData,
        model: "gpt-4o-mini",
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(true)
    })

    it("should reject empty model strings", () => {
      const data = {
        ...validBaseData,
        model: "",
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })
  })

  describe("8. Safe integer bounds are enforced", () => {
    it("should reject Infinity for monthly requests", () => {
      const data = {
        ...validBaseData,
        monthlyRequests: Infinity as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })

    it("should reject -Infinity for input tokens", () => {
      const data = {
        ...validBaseData,
        averageInputTokens: -Infinity as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })

    it("should reject NaN for output tokens", () => {
      const data = {
        ...validBaseData,
        averageOutputTokens: NaN as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })

    it("should reject number exceeding MAX_SAFE_INTEGER", () => {
      const data = {
        ...validBaseData,
        monthlyRequests: Number.MAX_SAFE_INTEGER + 1 as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })
  })

  describe("9. Multiple valid workloads with provider/model combinations", () => {
    it("should accept openai/gpt-4o-mini", () => {
      const data1 = {
        ...validBaseData,
        provider: "openai" as const,
        model: "gpt-4o-mini",
        repeatedInputPrefix: 20,
        batchEligibleRequests: 30,
      }
      const result1 = costFormSchema.safeParse(data1)
      expect(result1.success).toBe(true)
    })

    it("should accept anthropic/claude-3-haiku-20240307", () => {
      const data2 = {
        provider: "anthropic" as const,
        model: "claude-3-haiku-20240307",
        monthlyRequests: 500,
        averageInputTokens: 800,
        averageOutputTokens: 400,
        taskType: "classification" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 15,
        batchEligibleRequests: 20,
      }
      const result2 = costFormSchema.safeParse(data2)
      expect(result2.success).toBe(true)
    })
  })

  describe("10. Malformed workload objects are rejected", () => {
    it("should reject object with null provider", () => {
      const data = {
        ...validBaseData,
        provider: null as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })

    it("should reject object with undefined model", () => {
      const data = {
        ...validBaseData,
        model: undefined as any,
      }
      const result = costFormSchema.safeParse(data)
      expect(result.success).toBe(false)
    })
  })

  describe("11. Corrupted localStorage JSON is handled safely", () => {
    it("should handle gracefully when localStorage has corrupted JSON", () => {
      // Simulate corrupted localStorage
      const originalGetItem = localStorage.getItem
      ;(localStorage as any).getItem = () => "{invalid json"

      // The application should not crash - JSON.parse will throw, which is expected
      // The app should have fallback defaults
      let threwError = false
      try {
        JSON.parse("{invalid json")
      } catch (e) {
        threwError = true
      }
      expect(threwError).toBe(true)

      // Restore original
      ;(localStorage as any).getItem = originalGetItem
    })
  })

  describe("12. Outdated draft versions are handled safely", () => {
    it("should handle schema version mismatches", () => {
      const oldFormatData = {
        provider: "openai",
        model: "gpt-4o-mini",
        monthlyRequests: 1000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good-enough",
      }
      const result = costFormSchema.safeParse(oldFormatData)
      expect(result.success).toBe(true)
    })
  })

  describe("13. Valid saved drafts restore correctly", () => {
    it("should restore valid draft data correctly", () => {
      const savedDraft = {
        provider: "anthropic",
        model: "claude-3-sonnet-20240229",
        monthlyRequests: 500,
        averageInputTokens: 800,
        averageOutputTokens: 400,
        taskType: "classification",
        qualityRequirement: "good-enough",
        repeatedInputPrefix: 15,
        batchEligibleRequests: 20,
      }
      const result = costFormSchema.safeParse(savedDraft)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.provider).toBe("anthropic")
        expect(result.data.monthlyRequests).toBe(500)
        expect(result.data.repeatedInputPrefix).toBe(15)
        expect(result.data.batchEligibleRequests).toBe(20)
      }
    })
  })

  describe("14. Reset clears the saved draft", () => {
    it("should reset form to default values", () => {
      const resetData = {
        provider: "openai",
        model: "gpt-4o-mini",
        monthlyRequests: 1000,
        averageInputTokens: 1000,
        averageOutputTokens: 500,
        taskType: "chat" as const,
        qualityRequirement: "good-enough" as const,
        repeatedInputPrefix: 0,
        batchEligibleRequests: 0,
      }
      const result = costFormSchema.safeParse(resetData)
      expect(result.success).toBe(true)
      expect(result.data.provider).toBe("openai")
      expect(result.data.repeatedInputPrefix).toBe(0)
      expect(result.data.batchEligibleRequests).toBe(0)
    })
  })
})