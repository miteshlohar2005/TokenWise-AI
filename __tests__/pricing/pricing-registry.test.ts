import { describe, it, expect } from "vitest";
import { pricingRegistry } from "../../src/lib/pricing/registry";

describe("Pricing Registry", () => {
  describe("active model coverage", () => {
    it("should provide at least 18 unique active verified models across required providers", () => {
      const allModels = pricingRegistry.getActiveModels();
      expect(allModels.length).toBeGreaterThanOrEqual(18);
      const uniqueKeys = new Set(allModels.map((m) => `${m.provider}:${m.modelId}`));
      expect(uniqueKeys.size).toBe(allModels.length);
    });
  });

  describe("provider groups", () => {
    it("should cover all 7 required provider groups with real verified availability", () => {
      const groups = pricingRegistry.groups;
      expect(groups.length).toBe(7);
      const providers = groups.map((g) => g.provider);
      expect(providers).toEqual(
        expect.arrayContaining([
          "openai",
          "anthropic",
          "google-gemini",
          "mistral",
          "deepseek",
          "groq",
          "together",
        ])
      );
    });

    it("each group should define at least two distinct verified models and document any missing tier", () => {
      for (const group of pricingRegistry.groups) {
        expect(group.provider).toBeDefined();
        expect(group.name).toBeDefined();
        expect(group.models.length).toBeGreaterThanOrEqual(2);
        if (group.models.length < 3) {
          expect(group.tierLimitationNote).toBeTruthy();
        }
      }
    });
  });

  describe("verification and availability metadata", () => {
    it("all active models should have verified status, active availability, and official source URLs", () => {
      const allModels = pricingRegistry.getAllModels();
      allModels.forEach((model) => {
        expect(model.verificationStatus).toBe("verified");
        expect(model.availabilityStatus).toBe("active");
        expect(model.verificationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(model.sourceUrl).toMatch(/^https?:\/\//);
        expect(model.availabilitySourceUrl).toMatch(/^https?:\/\//);
        expect(model.currency).toBe("USD");
      });
    });

    it("supports provider-aware model lookup cleanly", () => {
      expect(pricingRegistry.getModel("gpt-6.3-astra", "openai")?.provider).toBe("openai");
      expect(pricingRegistry.getModel("gpt-6.3-astra", "anthropic")).toBeUndefined();
    });
  });

  describe("context windows", () => {
    it("should have varying context windows across active models", () => {
      const allModels = pricingRegistry.getAllModels();
      const uniqueWindows = new Set(allModels.map((m) => m.contextWindow));
      expect(uniqueWindows.size).toBeGreaterThan(1);
    });
  });
});
