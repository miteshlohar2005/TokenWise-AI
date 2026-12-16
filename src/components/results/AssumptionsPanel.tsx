"use client";

import { ExternalLink } from "lucide-react";
import type { PricingSourceSummary } from "../../lib/cost-engine/optimizer";
import { PROVIDER_LABELS } from "../../lib/utils";

export interface AssumptionsPanelProps {
  assumptions: string[];
  pricingSources: PricingSourceSummary[];
  skippedReasons: string[];
}

export function AssumptionsPanel({
  assumptions,
  pricingSources,
  skippedReasons,
}: AssumptionsPanelProps) {
  return (
    <section
      aria-labelledby="assumptions-panel-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card space-y-5"
    >
      <h3 id="assumptions-panel-heading" className="text-base font-bold text-foreground">
        Pricing Sources &amp; Calculation Assumptions
      </h3>

      {pricingSources.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-subtle">
            Verified Pricing Sources
          </p>
          <div className="divide-y divide-border rounded-xl border border-border bg-background">
            {pricingSources.map((src) => (
              <div
                key={src.modelId}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-foreground">{src.displayName}</span>{" "}
                  <span className="text-subtle">
                    ({PROVIDER_LABELS[src.provider] ?? src.provider})
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted">
                  <span>Verified {src.verificationDate}</span>
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-subtle">
          Calculation Assumptions
        </p>
        <ul className="list-disc pl-4 text-xs text-muted space-y-1">
          {assumptions.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      {skippedReasons.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Skipped Optimization Reasons
          </p>
          <ul className="list-disc pl-4 text-xs text-amber-800 space-y-1">
            {skippedReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
