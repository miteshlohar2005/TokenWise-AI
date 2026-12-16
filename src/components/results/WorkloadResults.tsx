"use client";

import type { WorkloadOptimizationResult } from "../../lib/cost-engine/optimizer";
import { PROVIDER_LABELS, formatCompactNumber, formatCompactTokenCount } from "../../lib/utils";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface WorkloadResultsProps {
  result: WorkloadOptimizationResult;
}

export function WorkloadResults({ result }: WorkloadResultsProps) {
  const { workload } = result;
  const providerLabel = PROVIDER_LABELS[workload.provider] ?? workload.provider;
  const totalTokens = result.monthlyInputTokens + result.monthlyOutputTokens;

  return (
    <article className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-surface-muted px-2 py-0.5 text-xs font-semibold text-muted">
              Workload #{result.workloadIndex + 1}
            </span>
            <span className="rounded-md border border-primary-border bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary">
              {providerLabel}
            </span>
            <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-xs text-foreground">
              {result.currentPricing.modelId}
            </span>
            {result.optimizedPricing.modelId !== result.currentPricing.modelId && (
              <span className="rounded-md border border-savings-border bg-savings-bg px-2 py-0.5 font-mono text-xs font-semibold text-savings">
                → {result.optimizedPricing.modelId}
              </span>
            )}
          </div>
        </div>
        <span className="text-xs font-semibold text-savings tabular-nums">
          Saves {formatUsd(result.monthlySavings)}/mo ({result.savingsPercentage.toFixed(1)}%)
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border/70 bg-background p-2.5">
          <dt className="text-[11px] font-medium text-subtle">Monthly tokens</dt>
          <dd
            className="mt-0.5 text-sm font-semibold text-foreground tabular-nums"
            title={`${formatCompactNumber(totalTokens)} tokens (${formatCompactNumber(
              result.monthlyInputTokens
            )} in / ${formatCompactNumber(result.monthlyOutputTokens)} out)`}
          >
            {formatCompactTokenCount(totalTokens)}
          </dd>
        </div>

        <div className="rounded-lg border border-border/70 bg-background p-2.5">
          <dt className="text-[11px] font-medium text-subtle">Baseline monthly</dt>
          <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
            {formatUsd(result.baselineMonthlyCost)}
          </dd>
        </div>

        <div className="rounded-lg border border-border/70 bg-background p-2.5">
          <dt className="text-[11px] font-medium text-subtle">Before Meterline</dt>
          <dd className="mt-0.5 text-sm font-semibold text-primary tabular-nums">
            {formatUsd(result.optimizedMonthlyCostBeforeMeterline)}
          </dd>
        </div>

        <div className="rounded-lg border border-savings-border/70 bg-savings-bg/70 p-2.5">
          <dt className="text-[11px] font-medium text-savings">Optimized monthly</dt>
          <dd className="mt-0.5 text-sm font-semibold text-savings tabular-nums">
            {formatUsd(result.optimizedMonthlyCost)}
          </dd>
        </div>
      </dl>

      {result.recommendations.length > 0 && (
        <div className="rounded-xl border border-savings-border bg-savings-bg/40 p-3 space-y-1">
          <p className="text-xs font-semibold text-savings">Applied recommendations</p>
          <ul className="list-disc pl-4 text-xs text-foreground space-y-0.5">
            {result.recommendations.map((rec, idx) => (
              <li key={idx}>{rec}</li>
            ))}
          </ul>
        </div>
      )}

      {result.skippedReasons.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1">
          <p className="text-xs font-semibold text-amber-900">Skipped optimizations</p>
          <ul className="list-disc pl-4 text-xs text-amber-800 space-y-0.5">
            {result.skippedReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
