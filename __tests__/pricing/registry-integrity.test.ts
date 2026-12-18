import { describe, it, expect } from "vitest";
import { pricingRegistry } from "../../src/lib/pricing/registry";

describe("Pricing Registry Integrity", () => {
  it("rejects duplicate provider and model combinations", () => {
    const models = pricingRegistry.getAllModels();
    const keys = models.map((model) => `${model.provider}:${model.modelId}`);

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("ensures tier assignments match registry positions", () => {
    for (const group of pricingRegistry.groups) {
      expect(group.models.length).toBeGreaterThanOrEqual(2);
      if (group.flagship) {
        expect(group.flagship.tier).toBe("flagship");
      }
      if (group.midTier) {
        expect(group.midTier.tier).toBe("mid-tier");
      }
      if (group.economical) {
        expect(group.economical.tier).toBe("economical");
      }
      for (const record of group.models) {
        expect(record.provider).toBe(group.provider);
        expect(["flagship", "mid-tier", "economical"]).toContain(record.tier);
      }
    }
  });

  it("ensures all token prices are finite and positive", () => {
    for (const model of pricingRegistry.getAllModels()) {
      expect(Number.isFinite(model.inputPricePerMillion)).toBe(true);
      expect(Number.isFinite(model.outputPricePerMillion)).toBe(true);
      expect(model.inputPricePerMillion).toBeGreaterThan(0);
      expect(model.outputPricePerMillion).toBeGreaterThan(0);
    }
  });

  it("excludes retired and historical models from active lookups and separates unverified records", () => {
    const activeIds = new Set(pricingRegistry.getActiveModels().map((m) => m.modelId));
    const historical = pricingRegistry.getHistoricalModels();

    expect(historical.length).toBeGreaterThanOrEqual(15);
    for (const legacy of historical) {
      expect(["deprecated", "retired"]).toContain(legacy.availabilityStatus);
      expect(activeIds.has(legacy.modelId)).toBe(false);
      expect(pricingRegistry.getModel(legacy.modelId, legacy.provider)).toBeUndefined();
    }
  });
});
