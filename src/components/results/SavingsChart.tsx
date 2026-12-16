"use client";

import type { PortfolioOptimizationResult } from "../../lib/cost-engine/optimizer";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface SavingsChartProps {
  result: PortfolioOptimizationResult;
}

export function SavingsChart({ result }: SavingsChartProps) {
  const maxCost = Math.max(result.currentMonthlyCost, 0.01);
  const currentWidthPct = result.currentMonthlyCost > 0 ? 100 : 0;
  const beforeMeterlinePct =
    result.currentMonthlyCost > 0
      ? Math.max(
          2,
          Math.min(100, Math.round((result.optimizedMonthlyCostBeforeMeterline / maxCost) * 100))
        )
      : 0;
  const optimizedPct =
    result.currentMonthlyCost > 0
      ? Math.max(2, Math.min(100, Math.round((result.optimizedMonthlyCost / maxCost) * 100)))
      : 0;

  const bars = [
    {
      label: "Current monthly baseline",
      value: result.currentMonthlyCost,
      pct: currentWidthPct,
      barClass: "bg-slate-400",
    },
    {
      label: "Optimized (before Meterline)",
      value: result.optimizedMonthlyCostBeforeMeterline,
      pct: result.optimizedMonthlyCostBeforeMeterline === 0 ? 0 : beforeMeterlinePct,
      barClass: "bg-primary",
    },
    {
      label: "Optimized (with Meterline 20%)",
      value: result.optimizedMonthlyCost,
      pct: result.optimizedMonthlyCost === 0 ? 0 : optimizedPct,
      barClass: "bg-savings",
    },
  ];

  return (
    <section
      aria-labelledby="savings-chart-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="savings-chart-heading" className="text-base font-bold text-foreground">
          Monthly Cost Comparison
        </h3>
        <span className="rounded-full border border-savings-border bg-savings-bg px-2.5 py-0.5 text-xs font-semibold text-savings tabular-nums">
          -{result.savingsPercentage.toFixed(1)}%
        </span>
      </div>

      <div
        role="img"
        aria-label={`Cost comparison chart: current monthly ${formatUsd(
          result.currentMonthlyCost
        )}, optimized before Meterline ${formatUsd(
          result.optimizedMonthlyCostBeforeMeterline
        )}, optimized with Meterline ${formatUsd(result.optimizedMonthlyCost)}.`}
        className="space-y-3"
      >
        {bars.map((bar) => (
          <div key={bar.label} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">{bar.label}</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatUsd(bar.value)}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className={`h-full rounded-full transition-all duration-300 ${bar.barClass}`}
                style={{ width: `${bar.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted border-t border-border pt-3 tabular-nums">
        Estimated monthly reduction: <strong className="text-savings">{formatUsd(result.monthlySavings)}</strong>{" "}
        ({formatUsd(result.annualSavings)}/year).
      </p>
    </section>
  );
}
