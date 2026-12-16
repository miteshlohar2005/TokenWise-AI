import { describe, it, expect } from "vitest"
import { pricingRegistry } from "../../src/lib/pricing/registry"

describe("Pricing Registry", () => {
  describe("model count", () => {
    it("should have at least 18 verified models across all provider groups", () => {
      const allModels = pricingRegistry.getAllModels()
      expect(allModels.length).toBeGreaterThanOrEqual(18)
    })
  })

  describe("provider groups", () => {
    it("should have 7 provider groups", () => {
      const groups = pricingRegistry.groups
      expect(groups.length).toBe(7)
    })

    it("each group should have a name and provider", () => {
      const groups = pricingRegistry.groups
      groups.forEach((group) => {
        expect(group.provider).toBeDefined()
        expect(group.name).toBeDefined()
        expect(group.flagship).toBeDefined()
        expect(group.midTier).toBeDefined()
        expect(group.economical).toBeDefined()
      })
    })
  })

  describe("verification status", () => {
    it("all models should have verified status", () => {
      const allModels = pricingRegistry.getAllModels()
      allModels.forEach((model) => {
        expect(model.verificationStatus).toBe("verified")
        expect(model.verificationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(model.sourceUrl).toMatch(/^https?:\/\//)
        expect(model.currency).toBe("USD")
      })
    })
  })

  describe("context windows", () => {
    it("should have varying context windows across models", () => {
      const allModels = pricingRegistry.getAllModels()
      const contextWindows = allModels.map((m) => m.contextWindow)
      // Should have diversity in context windows
      const uniqueWindows = new Set(contextWindows)
      expect(uniqueWindows.size).toBeGreaterThan(1)
    })
  })
})