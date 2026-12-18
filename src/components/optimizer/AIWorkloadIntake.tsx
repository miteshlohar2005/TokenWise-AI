"use client";

import { AlertCircle, CheckCircle2, Loader2, Sparkles, Trash2, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  costFormSchemaWithValidation,
  defaultModels,
  providerModels,
  type CostFormSchema,
} from "../../forms/cost-form.schema";
import {
  MAX_AI_INPUT_CHARS,
  type ExtractedWorkloadField,
  type ExtractionStatus,
} from "../../lib/ai/types";
import { PROVIDER_LABELS, cn } from "../../lib/utils";
import { Button } from "../ui/Button";
import { FormField } from "../ui/FormField";

export interface AIWorkloadIntakeProps {
  onConfirmWorkloads: (workloads: CostFormSchema[]) => void;
  onCancel: () => void;
}

interface ExtractWorkloadsResponsePayload {
  workloads?: ExtractedWorkloadField[];
  error?: string;
}

interface EditableAIWorkload {
  provider: string;
  model: string;
  monthlyRequests: string;
  averageInputTokens: string;
  averageOutputTokens: string;
  taskType: string;
  qualityRequirement: string;
  repeatedInputPrefix: string;
  batchEligibleRequests: string;
  statuses: {
    provider: ExtractionStatus;
    model: ExtractionStatus;
    monthlyRequests: ExtractionStatus;
    averageInputTokens: ExtractionStatus;
    averageOutputTokens: ExtractionStatus;
    taskType: ExtractionStatus;
    qualityRequirement: ExtractionStatus;
    repeatedInputPrefix: ExtractionStatus;
    batchEligibleRequests: ExtractionStatus;
  };
  explanations: Partial<Record<keyof EditableAIWorkload["statuses"], string>>;
}

const EXAMPLE_DESCRIPTION =
  "We run two workloads on OpenAI: a customer support chat on gpt-6.2-sol with 250,000 requests/month averaging 1,500 input tokens and 400 output tokens (about 40% repeated system prompt), plus nightly summarisation on gpt-6-luna with 50,000 requests/month, 2,000 input tokens, 300 output tokens, and 80% batch-eligible.";

const SUPPORTED_PROVIDERS = [
  "openai",
  "anthropic",
  "google-gemini",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const;

function normalizeStatus(raw: string | undefined): ExtractionStatus {
  const lower = (raw ?? "missing").toLowerCase();
  if (lower === "provided" || lower === "inferred" || lower === "missing") {
    return lower;
  }
  return "missing";
}

function toEditableWorkload(item: ExtractedWorkloadField): EditableAIWorkload {
  return {
    provider: item.provider ?? "",
    model: item.model ?? "",
    monthlyRequests:
      item.monthlyRequests !== null && item.monthlyRequests !== undefined
        ? String(item.monthlyRequests)
        : "",
    averageInputTokens:
      item.averageInputTokens !== null && item.averageInputTokens !== undefined
        ? String(item.averageInputTokens)
        : "",
    averageOutputTokens:
      item.averageOutputTokens !== null && item.averageOutputTokens !== undefined
        ? String(item.averageOutputTokens)
        : "",
    taskType: item.taskType ?? "",
    qualityRequirement: item.qualityRequirement ?? "",
    repeatedInputPrefix:
      item.repeatedInputPrefix !== null && item.repeatedInputPrefix !== undefined
        ? String(item.repeatedInputPrefix)
        : "0",
    batchEligibleRequests:
      item.batchEligibleRequests !== null && item.batchEligibleRequests !== undefined
        ? String(item.batchEligibleRequests)
        : "0",
    statuses: {
      provider: normalizeStatus(item.providerStatus?.status),
      model: normalizeStatus(item.modelStatus?.status),
      monthlyRequests: normalizeStatus(item.monthlyRequestsStatus?.status),
      averageInputTokens: normalizeStatus(item.averageInputTokensStatus?.status),
      averageOutputTokens: normalizeStatus(item.averageOutputTokensStatus?.status),
      taskType: normalizeStatus(item.taskTypeStatus?.status),
      qualityRequirement: normalizeStatus(item.qualityRequirementStatus?.status),
      repeatedInputPrefix: normalizeStatus(item.repeatedInputPrefixStatus?.status),
      batchEligibleRequests: normalizeStatus(item.batchEligibleRequestsStatus?.status),
    },
    explanations: {
      provider: item.providerStatus?.explanation,
      model: item.modelStatus?.explanation,
      monthlyRequests: item.monthlyRequestsStatus?.explanation,
      averageInputTokens: item.averageInputTokensStatus?.explanation,
      averageOutputTokens: item.averageOutputTokensStatus?.explanation,
      taskType: item.taskTypeStatus?.explanation,
      qualityRequirement: item.qualityRequirementStatus?.explanation,
      repeatedInputPrefix: item.repeatedInputPrefixStatus?.explanation,
      batchEligibleRequests: item.batchEligibleRequestsStatus?.explanation,
    },
  };
}

function parseIntegerField(raw: string): number {
  if (raw.trim() === "") return Number.NaN;
  return Number(raw);
}

function validateEditableWorkload(draft: EditableAIWorkload): {
  parsed: CostFormSchema | null;
  fieldErrors: Partial<Record<keyof EditableAIWorkload["statuses"], string>>;
} {
  const candidate = {
    provider: draft.provider,
    model: draft.model,
    monthlyRequests: parseIntegerField(draft.monthlyRequests),
    averageInputTokens: parseIntegerField(draft.averageInputTokens),
    averageOutputTokens: parseIntegerField(draft.averageOutputTokens),
    taskType: draft.taskType,
    qualityRequirement: draft.qualityRequirement,
    repeatedInputPrefix: parseIntegerField(draft.repeatedInputPrefix || "0"),
    batchEligibleRequests: parseIntegerField(draft.batchEligibleRequests || "0"),
  };

  const result = costFormSchemaWithValidation.safeParse(candidate);
  if (result.success) {
    return { parsed: result.data, fieldErrors: {} };
  }

  const fieldErrors: Partial<Record<keyof EditableAIWorkload["statuses"], string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof EditableAIWorkload["statuses"] | undefined;
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message.includes("NaN")
        ? "Required integer value"
        : issue.message;
    }
  }
  return { parsed: null, fieldErrors };
}

function FieldStatusBadge({
  status,
  explanation,
}: {
  status: ExtractionStatus;
  explanation?: string;
}) {
  const styles: Record<ExtractionStatus, string> = {
    provided: "border-savings-border bg-savings-bg text-savings",
    inferred: "border-amber-200 bg-amber-50 text-amber-800",
    missing: "border-red-200 bg-red-50 text-red-700",
  };
  const labels: Record<ExtractionStatus, string> = {
    provided: "Provided",
    inferred: "Inferred",
    missing: "Missing",
  };

  return (
    <span
      title={explanation}
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        styles[status]
      )}
    >
      {labels[status]}
    </span>
  );
}

const REVIEW_INPUT_CLASS =
  "h-9 w-full rounded-lg border border-border-strong bg-surface px-2.5 text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export function AIWorkloadIntake({
  onConfirmWorkloads,
  onCancel,
}: AIWorkloadIntakeProps) {
  const [description, setDescription] = useState("");
  const [reviewDrafts, setReviewDrafts] = useState<EditableAIWorkload[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);

  const handleDescriptionChange = useCallback(
    (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      const value = event.target.value;
      setDescription(value);
      if (value.length > MAX_AI_INPUT_CHARS) {
        setError(`Description exceeds maximum of ${MAX_AI_INPUT_CHARS} characters.`);
      } else {
        setError(null);
      }
    },
    []
  );

  const handleExtractWorkloads = useCallback(async () => {
    if (!description.trim()) {
      setError("Please enter a workload description before extracting.");
      return;
    }

    setIsExtracting(true);
    setError(null);
    setConfirmationError(null);

    try {
      const response = await fetch("/api/ai/extract-workloads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });

      const payload = (await response.json()) as ExtractWorkloadsResponsePayload;

      if (response.ok && Array.isArray(payload.workloads) && payload.workloads.length > 0) {
        setReviewDrafts(payload.workloads.map(toEditableWorkload));
        setError(null);
      } else {
        setReviewDrafts([]);
        setError(
          payload.error ||
            "Unable to extract workloads right now. You can switch to Manual Entry anytime."
        );
      }
    } catch {
      setReviewDrafts([]);
      setError(
        "Unable to reach the AI extraction service. Switch to Manual Entry to add workloads directly."
      );
    } finally {
      setIsExtracting(false);
    }
  }, [description]);

  const updateDraftField = (
    index: number,
    field: keyof EditableAIWorkload["statuses"],
    value: string
  ) => {
    setConfirmationError(null);
    setReviewDrafts((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const next: EditableAIWorkload = {
          ...item,
          [field]: value,
          statuses: {
            ...item.statuses,
            [field]: value.trim() === "" ? "missing" : "provided",
          },
        };
        if (field === "provider" && value in defaultModels) {
          const modelsForProvider = providerModels[value] ?? [];
          if (!modelsForProvider.includes(next.model)) {
            next.model = defaultModels[value] ?? "";
          }
        }
        return next;
      })
    );
  };

  const removeDraft = (index: number) => {
    setConfirmationError(null);
    setReviewDrafts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validationResults = useMemo(
    () => reviewDrafts.map(validateEditableWorkload),
    [reviewDrafts]
  );

  const allDraftsValid =
    reviewDrafts.length > 0 &&
    validationResults.every((res) => res.parsed !== null);

  const handleConfirm = () => {
    if (reviewDrafts.length === 0) {
      setConfirmationError("Extract at least one workload before confirming.");
      return;
    }

    const validated: CostFormSchema[] = [];
    for (const res of validationResults) {
      if (!res.parsed) {
        setConfirmationError(
          "Fix all missing or invalid fields below before adding extracted workloads."
        );
        return;
      }
      validated.push(res.parsed);
    }

    onConfirmWorkloads(validated);
  };

  const characterCount = description.length;

  return (
    <div className="space-y-6" data-testid="ai-workload-intake">
      {/* Prompt Input Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">
            Paste notes, architecture summaries, or monthly usage estimates in plain English.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setDescription(EXAMPLE_DESCRIPTION);
              setError(null);
            }}
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Use example
          </Button>
        </div>

        <FormField
          id="ai-description"
          label="Describe your AI workloads"
          required
          helperText={`Example: "${EXAMPLE_DESCRIPTION}"`}
        >
          <textarea
            id="ai-description"
            rows={5}
            onChange={handleDescriptionChange}
            value={description}
            maxLength={MAX_AI_INPUT_CHARS}
            placeholder="Describe models, monthly request counts, average input/output tokens, task types, repeated prompt prefixes, and batch eligibility..."
            className={cn(
              "min-h-[120px] w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-y",
              characterCount > MAX_AI_INPUT_CHARS && "border-error"
            )}
            aria-describedby="ai-description-helper ai-description-character-count"
            aria-invalid={characterCount > MAX_AI_INPUT_CHARS}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            id="ai-description-character-count"
            className={cn(
              "tabular-nums",
              characterCount > MAX_AI_INPUT_CHARS ? "text-error font-medium" : "text-subtle"
            )}
          >
            {characterCount}/{MAX_AI_INPUT_CHARS} characters
          </span>
          <span className="text-subtle">
            AI values require your review before adding to Configured Workloads.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleExtractWorkloads}
            disabled={isExtracting || !description.trim() || characterCount > MAX_AI_INPUT_CHARS}
            className="flex-1"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Extracting Workloads…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Extract Workloads
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isExtracting}
          >
            Cancel &amp; Manual Entry
          </Button>
        </div>
      </div>

      {/* Extraction Error Banner + Manual Fallback */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <p>{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded p-0.5 text-red-700 hover:bg-red-100 cursor-pointer"
              aria-label="Dismiss AI extraction error"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              Switch to Manual Entry
            </Button>
          </div>
        </div>
      )}

      {/* Editable Extracted Workload Review */}
      {reviewDrafts.length > 0 && (
        <div className="space-y-4 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Review Extracted Workloads ({reviewDrafts.length})
              </h3>
              <p className="text-xs text-muted">
                Verify inferred or missing fields below, then confirm to add them to your workspace.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <FieldStatusBadge status="provided" />
              <FieldStatusBadge status="inferred" />
              <FieldStatusBadge status="missing" />
            </div>
          </div>

          {confirmationError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{confirmationError}</span>
            </div>
          )}

          <div className="space-y-4">
            {reviewDrafts.map((draft, idx) => {
              const validation = validationResults[idx];
              const errors = validation?.fieldErrors ?? {};
              const modelsForProvider = providerModels[draft.provider] ?? [];
              const hasUnsupportedModel =
                Boolean(draft.model) && !modelsForProvider.includes(draft.model);

              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-background/70 p-4 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                    <span className="text-xs font-semibold text-foreground">
                      Extracted Workload #{idx + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      {validation?.parsed ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-savings">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Ready
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-error">
                          Needs review
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDraft(idx)}
                        aria-label={`Discard extracted workload ${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {/* Provider */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-provider`}
                          className="text-xs font-medium text-foreground"
                        >
                          Provider
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.provider}
                          explanation={draft.explanations.provider}
                        />
                      </div>
                      <select
                        id={`ai-workload-${idx}-provider`}
                        value={draft.provider}
                        onChange={(e) => updateDraftField(idx, "provider", e.target.value)}
                        className={cn(REVIEW_INPUT_CLASS, errors.provider && "border-error")}
                      >
                        {!SUPPORTED_PROVIDERS.includes(
                          draft.provider as (typeof SUPPORTED_PROVIDERS)[number]
                        ) && (
                          <option value={draft.provider}>
                            {draft.provider || "Select provider…"}
                          </option>
                        )}
                        {SUPPORTED_PROVIDERS.map((p) => (
                          <option key={p} value={p}>
                            {PROVIDER_LABELS[p] ?? p}
                          </option>
                        ))}
                      </select>
                      {errors.provider && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.provider}
                        </p>
                      )}
                    </div>

                    {/* Model */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-model`}
                          className="text-xs font-medium text-foreground"
                        >
                          Model
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.model}
                          explanation={draft.explanations.model}
                        />
                      </div>
                      <select
                        id={`ai-workload-${idx}-model`}
                        value={draft.model}
                        onChange={(e) => updateDraftField(idx, "model", e.target.value)}
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "font-mono",
                          errors.model && "border-error"
                        )}
                      >
                        {draft.model === "" && (
                          <option value="">Select supported model…</option>
                        )}
                        {hasUnsupportedModel && (
                          <option value={draft.model} disabled>
                            Unsupported: {draft.model}
                          </option>
                        )}
                        {modelsForProvider.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      {errors.model && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.model}
                        </p>
                      )}
                    </div>

                    {/* Monthly requests */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-requests`}
                          className="text-xs font-medium text-foreground"
                        >
                          Monthly requests
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.monthlyRequests}
                          explanation={draft.explanations.monthlyRequests}
                        />
                      </div>
                      <input
                        id={`ai-workload-${idx}-requests`}
                        type="number"
                        min={1}
                        step={1}
                        value={draft.monthlyRequests}
                        onChange={(e) =>
                          updateDraftField(idx, "monthlyRequests", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "tabular-nums",
                          errors.monthlyRequests && "border-error"
                        )}
                      />
                      {errors.monthlyRequests && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.monthlyRequests}
                        </p>
                      )}
                    </div>

                    {/* Average input tokens */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-inputTokens`}
                          className="text-xs font-medium text-foreground"
                        >
                          Avg input tokens
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.averageInputTokens}
                          explanation={draft.explanations.averageInputTokens}
                        />
                      </div>
                      <input
                        id={`ai-workload-${idx}-inputTokens`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.averageInputTokens}
                        onChange={(e) =>
                          updateDraftField(idx, "averageInputTokens", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "tabular-nums",
                          errors.averageInputTokens && "border-error"
                        )}
                      />
                      {errors.averageInputTokens && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.averageInputTokens}
                        </p>
                      )}
                    </div>

                    {/* Average output tokens */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-outputTokens`}
                          className="text-xs font-medium text-foreground"
                        >
                          Avg output tokens
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.averageOutputTokens}
                          explanation={draft.explanations.averageOutputTokens}
                        />
                      </div>
                      <input
                        id={`ai-workload-${idx}-outputTokens`}
                        type="number"
                        min={0}
                        step={1}
                        value={draft.averageOutputTokens}
                        onChange={(e) =>
                          updateDraftField(idx, "averageOutputTokens", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "tabular-nums",
                          errors.averageOutputTokens && "border-error"
                        )}
                      />
                      {errors.averageOutputTokens && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.averageOutputTokens}
                        </p>
                      )}
                    </div>

                    {/* Task type */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-taskType`}
                          className="text-xs font-medium text-foreground"
                        >
                          Task type
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.taskType}
                          explanation={draft.explanations.taskType}
                        />
                      </div>
                      <select
                        id={`ai-workload-${idx}-taskType`}
                        value={draft.taskType}
                        onChange={(e) => updateDraftField(idx, "taskType", e.target.value)}
                        className={cn(REVIEW_INPUT_CLASS, errors.taskType && "border-error")}
                      >
                        {draft.taskType === "" && <option value="">Select task type…</option>}
                        <option value="chat">Chat</option>
                        <option value="classification">Classification / extraction</option>
                        <option value="summarisation">Summarisation</option>
                        <option value="code-generation">Code generation</option>
                        <option value="rag">RAG / Q&amp;A</option>
                        <option value="agentic">Agentic / multi-step</option>
                      </select>
                      {errors.taskType && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.taskType}
                        </p>
                      )}
                    </div>

                    {/* Quality requirement */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-quality`}
                          className="text-xs font-medium text-foreground"
                        >
                          Quality floor
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.qualityRequirement}
                          explanation={draft.explanations.qualityRequirement}
                        />
                      </div>
                      <select
                        id={`ai-workload-${idx}-quality`}
                        value={draft.qualityRequirement}
                        onChange={(e) =>
                          updateDraftField(idx, "qualityRequirement", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          errors.qualityRequirement && "border-error"
                        )}
                      >
                        {draft.qualityRequirement === "" && (
                          <option value="">Select quality…</option>
                        )}
                        <option value="frontier">Must stay frontier</option>
                        <option value="good-enough">Good enough is fine</option>
                        <option value="cheapest">Cheapest that works</option>
                      </select>
                      {errors.qualityRequirement && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.qualityRequirement}
                        </p>
                      )}
                    </div>

                    {/* Repeated prefix */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-prefix`}
                          className="text-xs font-medium text-foreground"
                        >
                          Repeated prefix (%)
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.repeatedInputPrefix}
                          explanation={draft.explanations.repeatedInputPrefix}
                        />
                      </div>
                      <input
                        id={`ai-workload-${idx}-prefix`}
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.repeatedInputPrefix}
                        onChange={(e) =>
                          updateDraftField(idx, "repeatedInputPrefix", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "tabular-nums",
                          errors.repeatedInputPrefix && "border-error"
                        )}
                      />
                      {errors.repeatedInputPrefix && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.repeatedInputPrefix}
                        </p>
                      )}
                    </div>

                    {/* Batch eligible */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <label
                          htmlFor={`ai-workload-${idx}-batch`}
                          className="text-xs font-medium text-foreground"
                        >
                          Batch eligible (%)
                        </label>
                        <FieldStatusBadge
                          status={draft.statuses.batchEligibleRequests}
                          explanation={draft.explanations.batchEligibleRequests}
                        />
                      </div>
                      <input
                        id={`ai-workload-${idx}-batch`}
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={draft.batchEligibleRequests}
                        onChange={(e) =>
                          updateDraftField(idx, "batchEligibleRequests", e.target.value)
                        }
                        className={cn(
                          REVIEW_INPUT_CLASS,
                          "tabular-nums",
                          errors.batchEligibleRequests && "border-error"
                        )}
                      />
                      {errors.batchEligibleRequests && (
                        <p role="alert" className="text-[11px] text-error">
                          {errors.batchEligibleRequests}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleConfirm}
              disabled={!allDraftsValid}
              className="flex-1"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Confirm and Add Workloads
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => {
                setReviewDrafts([]);
                setConfirmationError(null);
                onCancel();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
