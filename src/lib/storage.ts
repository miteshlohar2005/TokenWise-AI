import {
  costFormSchema,
  defaultModels,
  type CostFormSchema,
} from "../forms/cost-form.schema";

export const WORKSPACE_STORAGE_KEY = "tokenwise-ai:workload-draft:v1";
export const WORKSPACE_SCHEMA_VERSION = 1;

export type StorageLoadStatus =
  | "idle"
  | "restored"
  | "corrupted-fallback"
  | "outdated-fallback"
  | "unavailable";

export interface PersistedWorkspaceState {
  version: number;
  updatedAt: string;
  draft: CostFormSchema;
  workloads: CostFormSchema[];
}

export interface StorageLoadResult {
  state: PersistedWorkspaceState | null;
  status: StorageLoadStatus;
  message?: string;
}

export interface StorageSaveResult {
  ok: boolean;
  updatedAt?: string;
  unavailable?: boolean;
  message?: string;
}

export function createDefaultWorkload(): CostFormSchema {
  return {
    provider: "openai",
    model: defaultModels.openai,
    monthlyRequests: 10000,
    averageInputTokens: 1200,
    averageOutputTokens: 400,
    taskType: "chat",
    qualityRequirement: "good-enough",
    repeatedInputPrefix: 0,
    batchEligibleRequests: 0,
  };
}

function isStorageAvailable(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    const testKey = "__tokenwise_storage_check__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadWorkspaceState(): StorageLoadResult {
  if (!isStorageAvailable()) {
    return {
      state: null,
      status: "unavailable",
      message: "Browser storage is unavailable. Workloads remain in session memory only.",
    };
  }

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
  } catch {
    return {
      state: null,
      status: "unavailable",
      message: "Browser storage could not be accessed. Workloads remain in session memory only.",
    };
  }

  if (!raw) {
    return { state: null, status: "idle" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      state: null,
      status: "corrupted-fallback",
      message: "Saved draft data was corrupted and could not be parsed. Using clean defaults.",
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      state: null,
      status: "corrupted-fallback",
      message: "Saved draft data had an unexpected format. Using clean defaults.",
    };
  }

  const record = parsed as Record<string, unknown>;
  if (record.version !== WORKSPACE_SCHEMA_VERSION) {
    return {
      state: null,
      status: "outdated-fallback",
      message: "An older draft schema version was found and safely reset to v1 defaults.",
    };
  }

  // Preserve structural drafts/workloads without silently substituting unsupported models
  const parsedDraft = costFormSchema.safeParse(record.draft);
  const draft = parsedDraft.success ? parsedDraft.data : createDefaultWorkload();

  const rawWorkloads = Array.isArray(record.workloads) ? record.workloads : [];
  const validWorkloads: CostFormSchema[] = [];
  for (const item of rawWorkloads) {
    const res = costFormSchema.safeParse(item);
    if (res.success) {
      validWorkloads.push(res.data);
    }
  }

  if (!parsedDraft.success && validWorkloads.length === 0) {
    return {
      state: null,
      status: "corrupted-fallback",
      message: "Saved draft values failed validation and were reset to defaults.",
    };
  }

  const updatedAt =
    typeof record.updatedAt === "string" && record.updatedAt.length > 0
      ? record.updatedAt
      : new Date().toISOString();

  return {
    state: {
      version: WORKSPACE_SCHEMA_VERSION,
      updatedAt,
      draft,
      workloads: validWorkloads,
    },
    status: "restored",
  };
}

export function saveWorkspaceState(
  draft: CostFormSchema,
  workloads: CostFormSchema[]
): StorageSaveResult {
  if (!isStorageAvailable()) {
    return {
      ok: false,
      unavailable: true,
      message: "Browser storage is unavailable.",
    };
  }

  const updatedAt = new Date().toISOString();
  const payload: PersistedWorkspaceState = {
    version: WORKSPACE_SCHEMA_VERSION,
    updatedAt,
    draft,
    workloads,
  };

  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
    return { ok: true, updatedAt };
  } catch {
    return {
      ok: false,
      unavailable: true,
      message: "Unable to save draft to browser storage.",
    };
  }
}

export function clearWorkspaceState(): StorageSaveResult {
  if (!isStorageAvailable()) {
    return {
      ok: false,
      unavailable: true,
      message: "Browser storage is unavailable.",
    };
  }

  try {
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    return { ok: true };
  } catch {
    return {
      ok: false,
      unavailable: true,
      message: "Unable to clear saved browser draft.",
    };
  }
}
