"use client";

import { Copy, Layers, Trash2 } from "lucide-react";
import type { CostFormSchema } from "../../forms/cost-form.schema";
import {
  PROVIDER_LABELS,
  QUALITY_LABELS,
  TASK_TYPE_LABELS,
  formatCompactNumber,
} from "../../lib/utils";
import { Button } from "../ui/Button";

export interface WorkloadCardProps {
  workload: CostFormSchema;
  index: number;
  onDuplicate: (idx: number) => void;
  onRemove: (idx: number) => void;
}

export function WorkloadCard({
  workload,
  index,
  onDuplicate,
  onRemove,
}: WorkloadCardProps) {
  const providerLabel = PROVIDER_LABELS[workload.provider] ?? workload.provider;
  const taskLabel = TASK_TYPE_LABELS[workload.taskType] ?? workload.taskType;
  const qualityLabel =
    QUALITY_LABELS[workload.qualityRequirement] ?? workload.qualityRequirement;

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
            <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-xs text-foreground">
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

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Monthly requests</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
            {formatCompactNumber(workload.monthlyRequests)}
          </dd>
        </div>
        <div className="rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Avg input / output</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
            {formatCompactNumber(workload.averageInputTokens)} /{" "}
            {formatCompactNumber(workload.averageOutputTokens)}
          </dd>
        </div>
        <div className="rounded-lg bg-background p-2.5 border border-border/70">
          <dt className="text-[11px] font-medium text-subtle">Monthly tokens</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
            {formatCompactNumber(monthlyInputTokens + monthlyOutputTokens)}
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
