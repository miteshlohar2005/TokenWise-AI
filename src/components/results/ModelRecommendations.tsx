"use client";

import { ExternalLink } from "lucide-react";
import type { ModelRecommendationItem } from "../../lib/cost-engine/optimizer";
import { PROVIDER_LABELS, formatCompactNumber } from "../../lib/utils";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface ModelRecommendationsProps {
  alternatives: ModelRecommendationItem[];
}

export function ModelRecommendations({ alternatives }: ModelRecommendationsProps) {
  const topThree = alternatives.slice(0, 3);

  return (
    <section
      aria-labelledby="model-recommendations-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card space-y-4"
    >
      <div>
        <h3 id="model-recommendations-heading" className="text-base font-bold text-foreground">
          Suitable Alternative Models
        </h3>
        <p className="text-xs text-muted mt-0.5">
          Up to three verified lower-cost alternatives matching task type and quality floor.
        </p>
      </div>

      {topThree.length === 0 ? (
        <p className="text-sm text-muted">
          No lower-cost alternative models matched your current task type and quality requirement.
        </p>
      ) : (
        <div className="space-y-3">
          {topThree.map((rec) => (
            <div
              key={`${rec.provider}-${rec.modelId}`}
              className="rounded-xl border border-border bg-background p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {rec.displayName}
                  </span>
                  <span className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted">
                    {PROVIDER_LABELS[rec.provider] ?? rec.provider} · {rec.tier}
                  </span>
                </div>
                <span className="rounded-full border border-savings-border bg-savings-bg px-2.5 py-0.5 text-xs font-semibold text-savings tabular-nums">
                  -{rec.estimatedSavingsPercentage.toFixed(1)}%
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-subtle">Input rate</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    ${rec.inputPricePerMillion.toFixed(3).replace(/0$/, "")}/M
                  </dd>
                </div>
                <div>
                  <dt className="text-subtle">Output rate</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    ${rec.outputPricePerMillion.toFixed(3).replace(/0$/, "")}/M
                  </dd>
                </div>
                <div>
                  <dt className="text-subtle">Context window</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatCompactNumber(rec.contextWindow)}
                  </dd>
                </div>
                <div>
                  <dt className="text-subtle">Est. monthly</dt>
                  <dd className="font-semibold text-savings tabular-nums">
                    {formatUsd(rec.estimatedMonthlyCost)}
                  </dd>
                </div>
              </dl>

              <p className="text-xs text-muted">
                <strong className="text-foreground">Quality trade-off:</strong>{" "}
                {rec.qualityTradeOff}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle border-t border-border pt-2">
                <a
                  href={rec.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Official pricing source
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
                <span>Verified {rec.verificationDate}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
