"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Cpu,
  Gauge,
  HardDrive,
  Layers,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import {
  costFormSchemaWithValidation,
  defaultModels,
  isModelSupportedForProvider,
  providerModels,
  type CostFormSchema,
} from "../../forms/cost-form.schema";
import {
  clearWorkspaceState,
  createDefaultWorkload,
  loadWorkspaceState,
  saveWorkspaceState,
} from "../../lib/storage";
import {
  PROVIDER_LABELS,
  cn,
  formatCompactNumber,
  formatCompactTokenCount,
} from "../../lib/utils";
import dynamic from "next/dynamic";
import { Button } from "../ui/Button";
import { FormField } from "../ui/FormField";
import { CalculateSavingsPanel } from "./CalculateSavingsPanel";
import { WorkloadCard } from "./WorkloadCard";

const AIWorkloadIntake = dynamic(
  () => import("./AIWorkloadIntake").then((mod) => mod.AIWorkloadIntake),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-xl border border-border bg-background/60 p-6 text-xs text-muted">
        Loading AI intake workspace…
      </div>
    ),
  }
);

type PersistenceBadgeState =
  | { kind: "idle"; label: string }
  | { kind: "saved"; label: string; timestamp: string }
  | { kind: "restored"; label: string; timestamp: string }
  | { kind: "cleared"; label: string }
  | { kind: "warning"; label: string }
  | { kind: "unavailable"; label: string };

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function normalizeFieldError(message: string | undefined, fallback: string): string | undefined {
  if (!message) return undefined;
  if (message.toLowerCase().includes("nan")) {
    return fallback;
  }
  return message;
}

const INPUT_BASE_CLASS =
  "h-11 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-subtle transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const INPUT_ERROR_CLASS = "border-error focus:border-error focus:ring-error/20";

export function OptimizerWorkspace() {
  const [workloads, setWorkloads] = useState<CostFormSchema[]>([]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [persistence, setPersistence] = useState<PersistenceBadgeState>({
    kind: "idle",
    label: "Ready — saves automatically",
  });
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<"manual" | "ai">("manual");
  const isHydratedRef = useRef(false);
  const workloadsRef = useRef<CostFormSchema[]>([]);
  const skipNextSaveRef = useRef(false);

  const defaultValues = useMemo(() => createDefaultWorkload(), []);

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    reset,
    trigger,
    watch,
    formState: { errors, submitCount },
  } = useForm<z.input<typeof costFormSchemaWithValidation>, unknown, CostFormSchema>({
    resolver: zodResolver(costFormSchemaWithValidation),
    defaultValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const selectedProvider = useWatch({ control, name: "provider" }) ?? "openai";
  const availableModels = useMemo(
    () => providerModels[selectedProvider] ?? [],
    [selectedProvider]
  );

  const sanitizeDraft = useCallback(
    (raw: Partial<z.input<typeof costFormSchemaWithValidation>>): CostFormSchema => ({
      provider: raw.provider ?? defaultValues.provider,
      model: raw.model ?? defaultValues.model,
      monthlyRequests:
        typeof raw.monthlyRequests === "number" && Number.isFinite(raw.monthlyRequests)
          ? raw.monthlyRequests
          : defaultValues.monthlyRequests,
      averageInputTokens:
        typeof raw.averageInputTokens === "number" &&
        Number.isFinite(raw.averageInputTokens)
          ? raw.averageInputTokens
          : defaultValues.averageInputTokens,
      averageOutputTokens:
        typeof raw.averageOutputTokens === "number" &&
        Number.isFinite(raw.averageOutputTokens)
          ? raw.averageOutputTokens
          : defaultValues.averageOutputTokens,
      taskType: raw.taskType ?? defaultValues.taskType,
      qualityRequirement: raw.qualityRequirement ?? defaultValues.qualityRequirement,
      repeatedInputPrefix:
        typeof raw.repeatedInputPrefix === "number" &&
        Number.isFinite(raw.repeatedInputPrefix)
          ? raw.repeatedInputPrefix
          : defaultValues.repeatedInputPrefix,
      batchEligibleRequests:
        typeof raw.batchEligibleRequests === "number" &&
        Number.isFinite(raw.batchEligibleRequests)
          ? raw.batchEligibleRequests
          : defaultValues.batchEligibleRequests,
    }),
    [defaultValues]
  );

  const persistSnapshot = useCallback(
    (nextDraft: CostFormSchema, nextWorkloads: CostFormSchema[]) => {
      const result = saveWorkspaceState(nextDraft, nextWorkloads);
      if (result.ok && result.updatedAt) {
        setPersistence({
          kind: "saved",
          label: "Draft saved",
          timestamp: formatTimestamp(result.updatedAt),
        });
      } else if (result.unavailable) {
        setPersistence({
          kind: "unavailable",
          label: "Storage unavailable (session only)",
        });
      }
    },
    []
  );

  workloadsRef.current = workloads;

  // Load persisted draft and workloads once on mount
  useEffect(() => {
    const loaded = loadWorkspaceState();
    if (loaded.status === "restored" && loaded.state) {
      skipNextSaveRef.current = true;
      workloadsRef.current = loaded.state.workloads;
      setWorkloads(loaded.state.workloads);
      reset(loaded.state.draft);
      if (
        !isModelSupportedForProvider(
          loaded.state.draft.provider,
          loaded.state.draft.model
        )
      ) {
        void trigger("model");
      }
      setPersistence({
        kind: "restored",
        label: "Draft restored",
        timestamp: formatTimestamp(loaded.state.updatedAt),
      });
    } else if (loaded.status === "corrupted-fallback" || loaded.status === "outdated-fallback") {
      setStorageWarning(loaded.message ?? "Saved draft was reset to defaults.");
      setPersistence({
        kind: "warning",
        label: "Corrupted draft reset",
      });
    } else if (loaded.status === "unavailable") {
      setStorageWarning(loaded.message ?? "Browser storage is unavailable.");
      setPersistence({
        kind: "unavailable",
        label: "Storage unavailable (session only)",
      });
    }
    isHydratedRef.current = true;
  }, [reset, trigger]);

  // Persist when form fields change via user interaction
  useEffect(() => {
    const subscription = watch((values) => {
      if (!isHydratedRef.current) return;
      if (skipNextSaveRef.current) {
        skipNextSaveRef.current = false;
        return;
      }
      persistSnapshot(sanitizeDraft(values), workloadsRef.current);
    });
    return () => subscription.unsubscribe();
  }, [watch, persistSnapshot, sanitizeDraft]);

  // Close reset modal on Escape
  useEffect(() => {
    if (!confirmResetOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmResetOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmResetOpen]);

  const handleProviderChange = (nextProvider: CostFormSchema["provider"]) => {
    const fallbackModel =
      defaultModels[nextProvider] ?? providerModels[nextProvider]?.[0] ?? "";
    setValue("provider", nextProvider, { shouldValidate: true, shouldDirty: true });
    setValue("model", fallbackModel, { shouldValidate: true, shouldDirty: true });
  };

  const onAddWorkload = (data: CostFormSchema) => {
    const nextWorkloads = [...workloads, data];
    setWorkloads(nextWorkloads);
    persistSnapshot(sanitizeDraft(getValues()), nextWorkloads);
    setActionFeedback(`Added ${PROVIDER_LABELS[data.provider] ?? data.provider} (${data.model}) workload.`);
  };

  const handleConfirmAIWorkloads = (confirmedWorkloads: CostFormSchema[]) => {
    if (confirmedWorkloads.length === 0) return;
    const nextWorkloads = [...workloads, ...confirmedWorkloads];
    setWorkloads(nextWorkloads);
    persistSnapshot(sanitizeDraft(getValues()), nextWorkloads);
    setInputMode("manual");
    setActionFeedback(
      `Added ${confirmedWorkloads.length} confirmed AI ${
        confirmedWorkloads.length === 1 ? "workload" : "workloads"
      }.`
    );
  };

  const handleDuplicateWorkload = (index: number) => {
    const target = workloads[index];
    if (!target) return;
    const copy: CostFormSchema = { ...target };
    const nextWorkloads = [...workloads];
    nextWorkloads.splice(index + 1, 0, copy);
    setWorkloads(nextWorkloads);
    persistSnapshot(sanitizeDraft(getValues()), nextWorkloads);
    setActionFeedback(`Duplicated Workload #${index + 1}.`);
  };

  const handleRemoveWorkload = (index: number) => {
    const nextWorkloads = workloads.filter((_, idx) => idx !== index);
    setWorkloads(nextWorkloads);
    persistSnapshot(sanitizeDraft(getValues()), nextWorkloads);
    setActionFeedback(`Removed Workload #${index + 1}.`);
  };

  const handleUpdateWorkloadModel = (index: number, nextModel: string) => {
    const target = workloads[index];
    if (!target) return;
    if (!isModelSupportedForProvider(target.provider, nextModel)) return;
    const nextWorkloads = workloads.map((item, idx) =>
      idx === index ? { ...item, model: nextModel } : item
    );
    setWorkloads(nextWorkloads);
    persistSnapshot(sanitizeDraft(getValues()), nextWorkloads);
    setActionFeedback(`Updated Workload #${index + 1} model to ${nextModel}.`);
  };

  const handleClearFormOnly = () => {
    const defaults = createDefaultWorkload();
    reset(defaults);
    persistSnapshot(defaults, workloads);
    setActionFeedback("Form inputs reset to defaults.");
  };

  const handleConfirmResetAll = () => {
    skipNextSaveRef.current = true;
    setWorkloads([]);
    reset(createDefaultWorkload());
    const cleared = clearWorkspaceState();
    setConfirmResetOpen(false);
    setStorageWarning(null);
    if (cleared.ok) {
      setPersistence({
        kind: "cleared",
        label: "Draft cleared",
      });
    }
    setActionFeedback("Workspace and saved draft were reset.");
  };

  const handleLoadSampleWorkload = () => {
    const sample: CostFormSchema = {
      provider: "openai",
      model: "gpt-6.3-astra",
      monthlyRequests: 250000,
      averageInputTokens: 1800,
      averageOutputTokens: 450,
      taskType: "rag",
      qualityRequirement: "good-enough",
      repeatedInputPrefix: 55,
      batchEligibleRequests: 25,
    };
    reset(sample);
    setActionFeedback("Sample RAG workload loaded into form.");
  };

  const totalMonthlyRequests = workloads.reduce(
    (sum, item) => sum + item.monthlyRequests,
    0
  );
  const totalMonthlyTokens = workloads.reduce(
    (sum, item) =>
      sum + item.monthlyRequests * (item.averageInputTokens + item.averageOutputTokens),
    0
  );

  const errorList = Object.entries(errors)
    .map(([key, err]) => ({
      field: key,
      message: err?.message,
    }))
    .filter((item): item is { field: string; message: string } => Boolean(item.message));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10 space-y-8">
      {/* Workspace Header Bar */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-border bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            AI Cost Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            LLM Cost Optimizer
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-muted leading-relaxed">
            Configure each AI workload, group token traffic and latency constraints, and save
            your portfolio in your browser for upcoming cost analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Workload Count Pill */}
          <div
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs"
            aria-live="polite"
          >
            <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>
              {workloads.length} {workloads.length === 1 ? "Workload" : "Workloads"}
            </span>
          </div>

          {/* Draft Persistence Indicator */}
          <div
            role="status"
            aria-live="polite"
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-xs",
              persistence.kind === "saved" || persistence.kind === "restored"
                ? "border-savings-border bg-savings-bg text-savings"
                : persistence.kind === "warning" || persistence.kind === "unavailable"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-border bg-surface text-muted"
            )}
          >
            <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {persistence.label}
              {"timestamp" in persistence && persistence.timestamp
                ? ` · ${persistence.timestamp}`
                : ""}
            </span>
          </div>

          {/* Reset Workspace Action */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            className="h-9"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset workspace
          </Button>
        </div>
      </div>

      {/* Storage Error / Corruption Banner */}
      {storageWarning && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Local draft notice</p>
              <p className="mt-0.5 text-xs text-amber-800">{storageWarning}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="rounded-lg p-1 text-amber-800 hover:bg-amber-100 cursor-pointer"
            aria-label="Dismiss storage notice"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Action Feedback Banner */}
      {actionFeedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-savings-border bg-savings-bg px-4 py-3 text-xs font-medium text-savings"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {actionFeedback}
          </span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="rounded-md p-1 hover:bg-savings-border/40 cursor-pointer"
            aria-label="Dismiss status message"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main Split Workspace: Form (Left) + Portfolio & Summary (Right) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Structured 4-Group Workload Form */}
        <section
          aria-labelledby="workload-editor-heading"
          className="lg:col-span-7 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4 mb-5">
            <div>
              <h2 id="workload-editor-heading" className="text-lg font-bold text-foreground">
                Add a Workload
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Enter workload metrics manually or describe your AI usage in plain English.
              </p>
            </div>
            {inputMode === "manual" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleLoadSampleWorkload}
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Fill sample
              </Button>
            )}
          </div>

          {/* Input Mode Switcher: Manual Entry vs Describe with AI */}
          <div
            role="group"
            aria-label="Workload input mode"
            className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-muted p-1"
          >
            <button
              type="button"
              aria-pressed={inputMode === "manual"}
              onClick={() => setInputMode("manual")}
              className={cn(
                "h-10 rounded-lg px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                inputMode === "manual"
                  ? "bg-surface text-foreground shadow-xs border border-border"
                  : "text-muted hover:text-foreground"
              )}
            >
              Manual Entry
            </button>
            <button
              type="button"
              aria-pressed={inputMode === "ai"}
              onClick={() => setInputMode("ai")}
              className={cn(
                "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                inputMode === "ai"
                  ? "bg-surface text-primary shadow-xs border border-primary-border"
                  : "text-muted hover:text-foreground"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Describe with AI
            </button>
          </div>

          {inputMode === "ai" && (
            <AIWorkloadIntake
              onConfirmWorkloads={handleConfirmAIWorkloads}
              onCancel={() => setInputMode("manual")}
            />
          )}

          {inputMode === "manual" && submitCount > 0 && errorList.length > 0 && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
            >
              <p className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Please fix {errorList.length} validation{" "}
                {errorList.length === 1 ? "issue" : "issues"} before adding this workload.
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onAddWorkload)}
            noValidate
            hidden={inputMode !== "manual"}
            className={cn("space-y-6", inputMode !== "manual" && "hidden")}
          >
            {/* Group 1: Model Configuration */}
            <fieldset className="rounded-xl border border-border bg-background/60 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-primary inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Model Configuration
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="provider"
                  label="Current provider"
                  required
                  helperText="Selecting a provider filters available models."
                  error={errors.provider?.message}
                >
                  <select
                    id="provider"
                    {...register("provider", {
                      onChange: (event) =>
                        handleProviderChange(
                          event.target.value as CostFormSchema["provider"]
                        ),
                    })}
                    aria-describedby="provider-helper"
                    aria-invalid={Boolean(errors.provider)}
                    className={cn(INPUT_BASE_CLASS, errors.provider && INPUT_ERROR_CLASS)}
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google-gemini">Google Gemini</option>
                    <option value="mistral">Mistral</option>
                    <option value="deepseek">DeepSeek</option>
                    <option value="groq">Groq</option>
                    <option value="together">Together AI</option>
                  </select>
                </FormField>

                <FormField
                  id="model"
                  label="Current model"
                  required
                  helperText="Strictly matched to the selected provider."
                  error={errors.model?.message}
                >
                  <Controller
                    name="model"
                    control={control}
                    render={({ field }) => {
                      const isSupportedDraftModel = availableModels.includes(field.value);
                      return (
                        <select
                          id="model"
                          name={field.name}
                          ref={field.ref}
                          value={field.value}
                          onChange={(event) => {
                            field.onChange(event);
                            void trigger("model");
                          }}
                          onBlur={field.onBlur}
                          aria-describedby="model-helper"
                          aria-invalid={Boolean(errors.model)}
                          className={cn(
                            INPUT_BASE_CLASS,
                            "font-mono text-xs sm:text-sm",
                            errors.model && INPUT_ERROR_CLASS
                          )}
                        >
                          {!isSupportedDraftModel && field.value && (
                            <option value={field.value} disabled>
                              Unsupported: {field.value}
                            </option>
                          )}
                          {availableModels.map((modelId) => (
                            <option key={modelId} value={modelId}>
                              {modelId}
                            </option>
                          ))}
                        </select>
                      );
                    }}
                  />
                </FormField>
              </div>
            </fieldset>

            {/* Group 2: Usage Metrics */}
            <fieldset className="rounded-xl border border-border bg-background/60 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-primary inline-flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                Usage Metrics
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField
                  id="monthlyRequests"
                  label="Monthly requests"
                  required
                  helperText="Positive whole number (≥ 1)."
                  error={normalizeFieldError(
                    errors.monthlyRequests?.message,
                    "Enter a positive whole number of requests"
                  )}
                >
                  <input
                    id="monthlyRequests"
                    type="number"
                    min={1}
                    step={1}
                    placeholder="e.g. 10000"
                    {...register("monthlyRequests", { valueAsNumber: true })}
                    aria-describedby="monthlyRequests-helper"
                    aria-invalid={Boolean(errors.monthlyRequests)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "tabular-nums",
                      errors.monthlyRequests && INPUT_ERROR_CLASS
                    )}
                  />
                </FormField>

                <FormField
                  id="averageInputTokens"
                  label="Average input tokens"
                  required
                  helperText="Prompt tokens per request (≥ 0)."
                  error={normalizeFieldError(
                    errors.averageInputTokens?.message,
                    "Enter non-negative input tokens"
                  )}
                >
                  <input
                    id="averageInputTokens"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="e.g. 1200"
                    {...register("averageInputTokens", { valueAsNumber: true })}
                    aria-describedby="averageInputTokens-helper"
                    aria-invalid={Boolean(errors.averageInputTokens)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "tabular-nums",
                      errors.averageInputTokens && INPUT_ERROR_CLASS
                    )}
                  />
                </FormField>

                <FormField
                  id="averageOutputTokens"
                  label="Average output tokens"
                  required
                  helperText="Completion tokens per request (≥ 0)."
                  error={normalizeFieldError(
                    errors.averageOutputTokens?.message,
                    "Enter non-negative output tokens"
                  )}
                >
                  <input
                    id="averageOutputTokens"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="e.g. 400"
                    {...register("averageOutputTokens", { valueAsNumber: true })}
                    aria-describedby="averageOutputTokens-helper"
                    aria-invalid={Boolean(errors.averageOutputTokens)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "tabular-nums",
                      errors.averageOutputTokens && INPUT_ERROR_CLASS
                    )}
                  />
                </FormField>
              </div>
            </fieldset>

            {/* Group 3: Workload Requirements */}
            <fieldset className="rounded-xl border border-border bg-background/60 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-primary inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Workload Requirements
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="taskType"
                  label="Task type"
                  required
                  helperText="Helps match model quality tiers to workload complexity."
                  error={errors.taskType?.message}
                >
                  <select
                    id="taskType"
                    {...register("taskType")}
                    aria-describedby="taskType-helper"
                    aria-invalid={Boolean(errors.taskType)}
                    className={cn(INPUT_BASE_CLASS, errors.taskType && INPUT_ERROR_CLASS)}
                  >
                    <option value="chat">Chat</option>
                    <option value="classification">Classification / extraction</option>
                    <option value="summarisation">Summarisation</option>
                    <option value="code-generation">Code generation</option>
                    <option value="rag">RAG / Q&amp;A</option>
                    <option value="agentic">Agentic / multi-step</option>
                  </select>
                </FormField>

                <FormField
                  id="qualityRequirement"
                  label="Quality requirement"
                  required
                  helperText="Controls allowable model downgrades."
                  error={errors.qualityRequirement?.message}
                >
                  <select
                    id="qualityRequirement"
                    {...register("qualityRequirement")}
                    aria-describedby="qualityRequirement-helper"
                    aria-invalid={Boolean(errors.qualityRequirement)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      errors.qualityRequirement && INPUT_ERROR_CLASS
                    )}
                  >
                    <option value="frontier">Must stay frontier</option>
                    <option value="good-enough">Good enough is fine</option>
                    <option value="cheapest">Cheapest that works</option>
                  </select>
                </FormField>
              </div>
            </fieldset>

            {/* Group 4: Optimization Opportunities */}
            <fieldset className="rounded-xl border border-savings-border/70 bg-savings-bg/30 p-4 sm:p-5 space-y-4">
              <legend className="px-1.5 text-xs font-semibold uppercase tracking-wider text-savings inline-flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Optimization Opportunities
              </legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  id="repeatedInputPrefix"
                  label="Repeated input prefix (%)"
                  helperText="Percentage of input tokens belonging to reusable system prompts or shared context. Not automatically equivalent to a guaranteed cache-hit rate."
                  error={normalizeFieldError(
                    errors.repeatedInputPrefix?.message,
                    "Enter a whole number between 0 and 100"
                  )}
                >
                  <input
                    id="repeatedInputPrefix"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    placeholder="0"
                    {...register("repeatedInputPrefix", { valueAsNumber: true })}
                    aria-describedby="repeatedInputPrefix-helper"
                    aria-invalid={Boolean(errors.repeatedInputPrefix)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "tabular-nums",
                      errors.repeatedInputPrefix && INPUT_ERROR_CLASS
                    )}
                  />
                </FormField>

                <FormField
                  id="batchEligibleRequests"
                  label="Batch-eligible requests (%)"
                  helperText="Percentage of requests that can wait up to 24 hours for batch processing."
                  error={normalizeFieldError(
                    errors.batchEligibleRequests?.message,
                    "Enter a whole number between 0 and 100"
                  )}
                >
                  <input
                    id="batchEligibleRequests"
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    placeholder="0"
                    {...register("batchEligibleRequests", { valueAsNumber: true })}
                    aria-describedby="batchEligibleRequests-helper"
                    aria-invalid={Boolean(errors.batchEligibleRequests)}
                    className={cn(
                      INPUT_BASE_CLASS,
                      "tabular-nums",
                      errors.batchEligibleRequests && INPUT_ERROR_CLASS
                    )}
                  />
                </FormField>
              </div>
            </fieldset>

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <Button type="submit" size="lg" className="flex-1">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add workload
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleClearFormOnly}
              >
                Clear inputs
              </Button>
            </div>
          </form>
        </section>

        {/* Right Column: Workload Portfolio & Usage Overview */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Volume Overview Card (Usage metrics only — cost analysis coming soon) */}
          <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">Portfolio Volume</h2>
              <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                Usage overview
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0 rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs text-subtle">Monthly requests</p>
                <p
                  className="mt-1 truncate text-xl font-bold text-foreground tabular-nums"
                  title={formatCompactNumber(totalMonthlyRequests)}
                >
                  {formatCompactTokenCount(totalMonthlyRequests)}
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-border bg-background p-3.5">
                <p className="text-xs text-subtle">Total monthly tokens</p>
                <p
                  className="mt-1 truncate text-xl font-bold text-foreground tabular-nums"
                  title={formatCompactNumber(totalMonthlyTokens)}
                >
                  {formatCompactTokenCount(totalMonthlyTokens)}
                </p>
              </div>
            </div>
          </div>

          {/* Saved Workloads List or Empty State */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Configured Workloads ({workloads.length})
              </h2>
            </div>

            {workloads.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center space-y-3">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-muted text-muted">
                  <Layers className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    No workloads added yet
                  </h3>
                  <p className="text-xs text-muted max-w-xs mx-auto leading-relaxed">
                    Use the form on the left and click &ldquo;Add workload&rdquo; to track
                    each AI feature, model, and optimization lever.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLoadSampleWorkload}
                >
                  Load sample values into form
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {workloads.map((workload, idx) => (
                  <WorkloadCard
                    key={`${workload.provider}-${workload.model}-${idx}`}
                    workload={workload}
                    index={idx}
                    onDuplicate={handleDuplicateWorkload}
                    onRemove={handleRemoveWorkload}
                    onUpdateModel={handleUpdateWorkloadModel}
                  />
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Calculate Savings & Results Dashboard */}
      <CalculateSavingsPanel workloads={workloads} />

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-elevated space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="reset-dialog-title" className="text-lg font-bold text-foreground">
                  Reset workspace and saved draft?
                </h2>
                <p className="mt-1 text-sm text-muted leading-relaxed">
                  This clears all {workloads.length} configured{" "}
                  {workloads.length === 1 ? "workload" : "workloads"}, resets the form to
                  defaults, and clears your saved browser draft.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-muted cursor-pointer"
                aria-label="Close confirmation dialog"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                onClick={handleConfirmResetAll}
              >
                Confirm reset
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
