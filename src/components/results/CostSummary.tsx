"use client";

import type { PortfolioOptimizationResult } from "../../lib/cost-engine/optimizer";
import { formatCompactNumber } from "../../lib/utils";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface CostSummaryProps {
  result: PortfolioOptimizationResult;
}

export function CostSummary({ result }: CostSummaryProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="text-xs font-medium text-subtle">Current monthly cost</p>
          <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
            {formatUsd(result.currentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Annual: {formatUsd(result.currentAnnualCost)}
          </p>
        </div>

        <div className="rounded-xl border border-savings-border bg-savings-bg/50 p-4">
          <p className="text-xs font-semibold text-savings">Optimized monthly cost</p>
          <p className="mt-1 text-2xl font-bold text-savings tabular-nums">
            {formatUsd(result.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-savings tabular-nums">
            Annual: {formatUsd(result.optimizedAnnualCost)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-background p-3.5">
          <p className="text-xs text-subtle">Optimized before Meterline</p>
          <p className="mt-1 text-base font-bold text-foreground tabular-nums">
            {formatUsd(result.optimizedMonthlyCostBeforeMeterline)}
            <span className="text-xs font-normal text-subtle">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-primary-border bg-primary-light/50 p-3.5">
          <p className="text-xs text-primary font-medium">Meterline discount (20%)</p>
          <p className="mt-1 text-base font-bold text-primary tabular-nums">
            -{formatUsd(result.meterlineDiscountAmount)}
            <span className="text-xs font-normal text-muted">/mo</span>
          </p>
        </div>

        <div className="rounded-xl border border-savings-border bg-savings-bg/70 p-3.5">
          <p className="text-xs font-semibold text-savings">Total savings</p>
          <p className="mt-1 text-base font-bold text-savings tabular-nums">
            {formatUsd(result.monthlySavings)}/mo ({result.savingsPercentage.toFixed(1)}%)
          </p>
          <p className="mt-0.5 text-[11px] text-savings tabular-nums">
            {formatUsd(result.annualSavings)}/yr across {formatCompactNumber(result.workloadCount)}{" "}
            {result.workloadCount === 1 ? "workload" : "workloads"}
          </p>
        </div>
      </div>
    </div>
  );
}
