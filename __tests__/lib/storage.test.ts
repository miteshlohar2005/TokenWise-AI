import { beforeEach, describe, expect, it } from "vitest";
import {
  costFormSchemaWithValidation,
  defaultModels,
  providerModels,
} from "../../src/forms/cost-form.schema";
import {
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_STORAGE_KEY,
  clearWorkspaceState,
  createDefaultWorkload,
  loadWorkspaceState,
  saveWorkspaceState,
} from "../../src/lib/storage";

describe("Workspace Storage & Provider/Model Validation", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("rejects mismatched provider and model via costFormSchemaWithValidation", () => {
    const result = costFormSchemaWithValidation.safeParse({
      ...createDefaultWorkload(),
      provider: "anthropic",
      model: "gpt-4o-mini",
    });
    expect(result.success).toBe(false);
  });

  it("accepts every provider with its default model", () => {
    for (const [provider, models] of Object.entries(providerModels)) {
      const result = costFormSchemaWithValidation.safeParse({
        ...createDefaultWorkload(),
        provider,
        model: defaultModels[provider] ?? models[0],
      });
      expect(result.success).toBe(true);
    }
  });

  it("returns idle when no saved draft exists", () => {
    const loaded = loadWorkspaceState();
    expect(loaded.status).toBe("idle");
    expect(loaded.state).toBeNull();
  });

  it("saves and restores draft and workloads cleanly", () => {
    const draft = { ...createDefaultWorkload(), monthlyRequests: 25000 };
    const workload = {
      ...createDefaultWorkload(),
      provider: "anthropic" as const,
      model: "claude-3-haiku-20240307",
      repeatedInputPrefix: 40,
      batchEligibleRequests: 25,
    };

    const saved = saveWorkspaceState(draft, [workload]);
    expect(saved.ok).toBe(true);

    const loaded = loadWorkspaceState();
    expect(loaded.status).toBe("restored");
    expect(loaded.state?.version).toBe(WORKSPACE_SCHEMA_VERSION);
    expect(loaded.state?.draft.monthlyRequests).toBe(25000);
    expect(loaded.state?.workloads).toHaveLength(1);
    expect(loaded.state?.workloads[0]?.model).toBe("claude-3-haiku-20240307");
  });

  it("falls back safely on corrupted JSON in localStorage", () => {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, "{not valid json");
    const loaded = loadWorkspaceState();
    expect(loaded.status).toBe("corrupted-fallback");
    expect(loaded.state).toBeNull();
  });

  it("falls back safely on outdated schema version", () => {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: 0,
        draft: createDefaultWorkload(),
        workloads: [],
      })
    );
    const loaded = loadWorkspaceState();
    expect(loaded.status).toBe("outdated-fallback");
    expect(loaded.state).toBeNull();
  });

  it("clears saved draft from localStorage", () => {
    saveWorkspaceState(createDefaultWorkload(), [createDefaultWorkload()]);
    expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).not.toBeNull();

    const cleared = clearWorkspaceState();
    expect(cleared.ok).toBe(true);
    expect(localStorage.getItem(WORKSPACE_STORAGE_KEY)).toBeNull();
  });
});
