"use client";

import type { PortfolioOptimizationResult } from "../../lib/cost-engine/optimizer";
import {
  AssumptionsPanel,
  BusinessCTA,
  CostSummary,
  ModelRecommendations,
  SavingsBreakdown,
  SavingsChart,
  WorkloadResults,
} from "./index";

export interface ResultsDashboardProps {
  result: PortfolioOptimizationResult;
  reportPublicId?: string | null;
  onRequestConsultation?: () => void;
}

export function ResultsDashboard({
  result,
  reportPublicId = null,
  onRequestConsultation,
}: ResultsDashboardProps) {
  const defaultProviders = Array.from(
    new Set(result.workloads.map((w) => w.workload.provider))
  );
  const defaultModels = Array.from(
    new Set(result.workloads.map((w) => w.workload.model))
  );
  return (
    <section
      aria-labelledby="results-dashboard-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:p-8 shadow-card space-y-8"
    >
      <div className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="results-dashboard-heading" className="text-xl sm:text-2xl font-bold text-foreground">
            Cost Optimization Results
          </h2>
          <p className="text-sm text-muted mt-0.5">
            Deterministic estimates across {result.workloadCount}{" "}
            {result.workloadCount === 1 ? "workload" : "workloads"} using verified provider rate cards.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-6">
          <CostSummary result={result} />
          <SavingsBreakdown result={result} />

          <div className="space-y-4">
            <h3 className="text-base font-bold text-foreground">
              Per-Workload Analysis ({result.workloads.length})
            </h3>
            {result.workloads.map((workloadResult) => (
              <WorkloadResults
                key={`${workloadResult.workloadIndex}-${workloadResult.workload.model}`}
                result={workloadResult}
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <SavingsChart result={result} />
          <ModelRecommendations alternatives={result.alternativeModels} />
          <BusinessCTA
            monthlySavings={result.monthlySavings}
            monthlySavingsBeforeMeterline={result.monthlySavingsBeforeMeterline}
            reportPublicId={reportPublicId}
            defaultProviders={defaultProviders}
            defaultModels={defaultModels}
            onRequestConsultation={onRequestConsultation}
          />
          <AssumptionsPanel
            assumptions={result.assumptions}
            pricingSources={result.pricingSources}
            skippedReasons={result.skippedReasons}
          />
        </div>
      </div>
    </section>
  );
}
