import { beforeEach, describe, expect, it } from "vitest";
import {
  costFormSchema,
  costFormSchemaWithValidation,
  defaultModels,
  isModelSupportedForProvider,
  modelRegistry,
  providerModels,
} from "../../src/forms/cost-form.schema";
import { pricingRegistry } from "../../src/lib/pricing/registry";
import {
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_STORAGE_KEY,
  createDefaultWorkload,
  loadWorkspaceState,
} from "../../src/lib/storage";

describe("Pricing Registry & Form Schema Consistency", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("matches every provider in costFormSchema with pricingRegistry and providerModels", () => {
    const schemaProviders = costFormSchema.shape.provider.options;
    const registryProviders = pricingRegistry.groups.map((g) => g.provider);

    expect(schemaProviders).toHaveLength(registryProviders.length);
    for (const provider of schemaProviders) {
      expect(registryProviders).toContain(provider);
      expect(providerModels[provider]).toBeDefined();
      expect(providerModels[provider].length).toBeGreaterThan(0);
    }
  });

  it("ensures every selectable model in providerModels exists in pricingRegistry for that provider", () => {
    for (const [provider, models] of Object.entries(providerModels)) {
      expect(modelRegistry[provider]).toEqual(models);
      for (const modelId of models) {
        const record = pricingRegistry.getModel(modelId);
        expect(record).toBeDefined();
        expect(record?.provider).toBe(provider);
        expect(isModelSupportedForProvider(provider, modelId)).toBe(true);
      }
    }
  });

  it("ensures every model in pricingRegistry is selectable under its provider", () => {
    for (const model of pricingRegistry.getAllModels()) {
      expect(providerModels[model.provider]).toContain(model.modelId);
    }
  });

  it("ensures every provider default model is valid and passes cross-validation", () => {
    for (const [provider, modelId] of Object.entries(defaultModels)) {
      expect(providerModels[provider]).toContain(modelId);
      const result = costFormSchemaWithValidation.safeParse({
        ...createDefaultWorkload(),
        provider,
        model: modelId,
      });
      expect(result.success).toBe(true);
    }
  });

  it("excludes unsupported models gemini-1.0-pro, mistral-small-2311, and together/gemini-1.5-pro", () => {
    expect(providerModels["google-gemini"]).not.toContain("gemini-1.0-pro");
    expect(providerModels.mistral).not.toContain("mistral-small-2311");
    expect(providerModels.together).not.toContain("gemini-1.5-pro");

    const unsupportedCases = [
      { provider: "google-gemini", model: "gemini-1.0-pro" },
      { provider: "mistral", model: "mistral-small-2311" },
      { provider: "together", model: "gemini-1.5-pro" },
    ] as const;

    for (const testCase of unsupportedCases) {
      expect(isModelSupportedForProvider(testCase.provider, testCase.model)).toBe(false);
      const result = costFormSchemaWithValidation.safeParse({
        ...createDefaultWorkload(),
        provider: testCase.provider,
        model: testCase.model,
      });
      expect(result.success).toBe(false);
    }
  });

  it("preserves existing saved workloads with unsupported models without silent substitution", () => {
    const legacyWorkload = {
      ...createDefaultWorkload(),
      provider: "google-gemini",
      model: "gemini-1.0-pro",
    };
    const legacyDraft = {
      ...createDefaultWorkload(),
      provider: "mistral",
      model: "mistral-small-2311",
    };

    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: WORKSPACE_SCHEMA_VERSION,
        updatedAt: "2026-12-16T12:00:00.000Z",
        draft: legacyDraft,
        workloads: [legacyWorkload],
      })
    );

    const loaded = loadWorkspaceState();
    expect(loaded.status).toBe("restored");
    expect(loaded.state?.draft.model).toBe("mistral-small-2311");
    expect(loaded.state?.workloads).toHaveLength(1);
    expect(loaded.state?.workloads[0]?.model).toBe("gemini-1.0-pro");
  });
});
