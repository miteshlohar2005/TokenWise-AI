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

export interface SavingsBreakdownProps {
  result: PortfolioOptimizationResult;
}

export function SavingsBreakdown({ result }: SavingsBreakdownProps) {
  const levers = [
    {
      label: "Model substitution",
      amount: result.breakdown.modelSubstitution,
      note: "Quality-constrained model tier optimization",
    },
    ...(result.breakdown.intelligentRouting > 0
      ? [
          {
            label: "Intelligent routing (80/20)",
            amount: result.breakdown.intelligentRouting,
            note: "80% mid-tier/economical + 20% flagship fallback",
          },
        ]
      : []),
    {
      label: "Prompt caching",
      amount: result.breakdown.promptCaching,
      note: "Reusable prefix tokens (>= 1,024 tokens/req)",
    },
    {
      label: "Batch processing",
      amount: result.breakdown.batchProcessing,
      note: "Verified provider batch rates only",
    },
    {
      label: "Meterline committed discount (20%)",
      amount: result.breakdown.meterlineDiscount,
      note: "Applied after verified optimization levers",
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-background/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Incremental Savings Attribution
        </h3>
        <span className="text-xs text-subtle">Monthly USD</span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {levers.map((lever) => (
          <div
            key={lever.label}
            className="rounded-lg border border-border bg-surface p-3 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground">{lever.label}</p>
              <p className="text-[11px] text-subtle truncate">{lever.note}</p>
            </div>
            <span
              className={
                lever.amount > 0
                  ? "text-sm font-semibold text-savings tabular-nums shrink-0"
                  : "text-sm font-medium text-muted tabular-nums shrink-0"
              }
            >
              {lever.amount > 0 ? `-${formatUsd(lever.amount)}` : "$0.00"}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
        <span className="text-muted">
          Savings before Meterline:{" "}
          <strong className="text-foreground tabular-nums">
            {formatUsd(result.monthlySavingsBeforeMeterline)}/mo
          </strong>
        </span>
        <span className="text-savings font-semibold tabular-nums">
          Total monthly savings: {formatUsd(result.monthlySavings)}/mo ({result.savingsPercentage.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
}
