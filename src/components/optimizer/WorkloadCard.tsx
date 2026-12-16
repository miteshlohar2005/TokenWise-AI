"use client";

import { AlertCircle, Copy, Layers, Trash2 } from "lucide-react";
import {
  isModelSupportedForProvider,
  providerModels,
  type CostFormSchema,
} from "../../forms/cost-form.schema";
import {
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_TYPE_LABELS,
  cn,
  formatCompactNumber,
  formatCompactTokenCount,
} from "../../lib/utils";
import { Button } from "../ui/Button";

export interface WorkloadCardProps {
  workload: CostFormSchema;
  index: number;
  onDuplicate: (idx: number) => void;
  onRemove: (idx: number) => void;
  onUpdateModel?: (idx: number, nextModel: string) => void;
}

export function WorkloadCard({
  workload,
  index,
  onDuplicate,
  onRemove,
  onUpdateModel,
}: WorkloadCardProps) {
  const providerLabel = PROVIDER_LABELS[workload.provider] ?? workload.provider;
  const taskLabel = TASK_TYPE_LABELS[workload.taskType] ?? workload.taskType;
  const qualityLabel =
    QUALITY_LABELS[workload.qualityRequirement] ?? workload.qualityRequirement;

  const isSupportedModel = isModelSupportedForProvider(
    workload.provider,
    workload.model
  );
  const supportedModels = providerModels[workload.provider] ?? [];

  const monthlyInputTokens = workload.monthlyRequests * workload.averageInputTokens;
  const monthlyOutputTokens = workload.monthlyRequests * workload.averageOutputTokens;

  return (
    <article
      className="rounded-xl border border-border bg-surface p-5 shadow-card transition-colors hover:border-border-strong"
      aria-label={`Workload ${index + 1}: ${providerLabel} ${workload.model}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-border pb-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold text-muted">
              <Layers className="h-3 w-3" aria-hidden="true" />
              Workload #{index + 1}
            </span>
            <span className="rounded-md border border-primary-border bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
              {providerLabel}
            </span>
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 font-mono text-xs",
                isSupportedModel
                  ? "border-border bg-background text-foreground"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              {workload.model}
            </span>
          </div>
          <p className="text-xs text-subtle">
            {taskLabel} · Quality: <span className="font-medium text-foreground">{qualityLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onDuplicate(index)}
            aria-label={`Duplicate workload ${index + 1}`}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Duplicate
          </Button>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => onRemove(index)}
            aria-label={`Remove workload ${index + 1}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </Button>
        </div>
      </div>

      {!isSupportedModel && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50/70 p-3.5 space-y-2.5"
        >
          <div className="flex items-start gap-2 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
            <p>
              Model <span className="font-mono font-semibold">{workload.model}</span> is not
              supported in the verified pricing registry for {providerLabel}. Select a
              supported model below to calculate savings.
            </p>
          </div>
          {onUpdateModel && supportedModels.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <label
                htmlFor={`workload-${index}-model-select`}
                className="text-xs font-medium text-red-900 shrink-0"
              >
                Select supported model:
              </label>
              <select
                id={`workload-${index}-model-select`}
                value=""
                onChange={(event) => {
                  if (event.target.value) {
                    onUpdateModel(index, event.target.value);
                  }
                }}
                aria-label={`Select supported model for workload ${index + 1}`}
                className="h-9 flex-1 rounded-lg border border-red-300 bg-surface px-2.5 font-mono text-xs text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="" disabled>
                  Choose a supported {providerLabel} model…
                </option>
                {supportedModels.map((modelId) => (
                  <option key={modelId} value={modelId}>
                    {modelId}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="min-w-0 rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Monthly requests</dt>
          <dd
            className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums"
            title={formatCompactNumber(workload.monthlyRequests)}
            aria-label={`${formatCompactNumber(workload.monthlyRequests)} monthly requests`}
          >
            {formatCompactTokenCount(workload.monthlyRequests)}
          </dd>
        </div>
        <div className="min-w-0 rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Avg input / output</dt>
          <dd
            className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums"
            title={`${formatCompactNumber(workload.averageInputTokens)} input / ${formatCompactNumber(
              workload.averageOutputTokens
            )} output tokens`}
          >
            {formatCompactTokenCount(workload.averageInputTokens)} /{" "}
            {formatCompactTokenCount(workload.averageOutputTokens)}
          </dd>
        </div>
        <div className="min-w-0 rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Monthly tokens</dt>
          <dd
            className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums"
            title={`${formatCompactNumber(monthlyInputTokens + monthlyOutputTokens)} total tokens`}
            aria-label={`${formatCompactNumber(
              monthlyInputTokens + monthlyOutputTokens
            )} monthly tokens`}
          >
            {formatCompactTokenCount(monthlyInputTokens + monthlyOutputTokens)}
          </dd>
        </div>
        <div className="rounded-lg bg-savings-bg/70 p-2.5 border border-savings-border/70">
          <dt className="text-[11px] font-medium text-savings">Repeated prefix</dt>
          <dd className="mt-0.5 text-sm font-semibold text-savings tabular-nums">
            {workload.repeatedInputPrefix}%
          </dd>
        </div>
        <div className="rounded-lg bg-savings-bg/70 p-2.5 border border-savings-border/70">
          <dt className="text-[11px] font-medium text-savings">Batch eligible</dt>
          <dd className="mt-0.5 text-sm font-semibold text-savings tabular-nums">
            {workload.batchEligibleRequests}%
          </dd>
        </div>
      </dl>
    </article>
  );
}
