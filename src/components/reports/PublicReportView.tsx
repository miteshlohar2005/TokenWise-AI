"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck2, FileText } from "lucide-react";
import type { PublicOptimizationReport } from "../../lib/supabase-types";
import type {
  PortfolioOptimizationResult,
  WorkloadOptimizationResult,
} from "../../lib/cost-engine/optimizer";
import type { PricingRecord } from "../../lib/pricing/types";
import type { CostFormSchema } from "../../forms/cost-form.schema";
import { ResultsDashboard } from "../results/ResultsDashboard";
import { ShareReportActions } from "./ShareReportActions";

export interface PublicReportViewProps {
  report: PublicOptimizationReport;
  appBaseUrl: string;
}

function toDisplayPortfolioResult(
  report: PublicOptimizationReport
): PortfolioOptimizationResult {
  const pub = report.optimization_result;

  const mapPricing = (
    item: PublicOptimizationReport["optimization_result"]["workloads"][number]["currentPricing"]
  ): PricingRecord => ({
    provider: item.provider,
    modelId: item.modelId,
    displayName: item.displayName,
    tier: item.tier as PricingRecord["tier"],
    inputPricePerMillion: item.inputPricePerMillion,
    outputPricePerMillion: item.outputPricePerMillion,
    cachedInputPricePerMillion: item.cachedInputPricePerMillion,
    contextWindow: item.contextWindow,
    supportedTaskTypes: item.supportedTaskTypes as PricingRecord["supportedTaskTypes"],
    sourceUrl: item.sourceUrl,
    availabilitySourceUrl: item.sourceUrl,
    verificationDate: item.verificationDate,
    verificationStatus: item.verificationStatus as PricingRecord["verificationStatus"],
    availabilityStatus: "active",
    currency: "USD",
    pricingVersion: report.pricing_snapshot_version,
  });

  const workloads: WorkloadOptimizationResult[] = pub.workloads.map((w) => ({
    workloadIndex: w.workloadIndex,
    workload: {
      provider: w.workload.provider as CostFormSchema["provider"],
      model: w.workload.model,
      monthlyRequests: w.workload.monthlyRequests,
      averageInputTokens: w.workload.averageInputTokens,
      averageOutputTokens: w.workload.averageOutputTokens,
      taskType: w.workload.taskType as CostFormSchema["taskType"],
      qualityRequirement: w.workload.qualityRequirement as CostFormSchema["qualityRequirement"],
      repeatedInputPrefix: w.workload.repeatedInputPrefix ?? 0,
      batchEligibleRequests: w.workload.batchEligibleRequests ?? 0,
    },
    currentPricing: mapPricing(w.currentPricing),
    optimizedPricing: mapPricing(w.optimizedPricing),
    routing: w.routing ?? {
      applied: false,
      routedSharePct: 0,
      retainedSharePct: 100,
      routedModelId: null,
      retainedModelId: w.currentPricing.modelId,
      reason: "Standard baseline configuration",
    },
    monthlyInputTokens: w.monthlyInputTokens,
    monthlyOutputTokens: w.monthlyOutputTokens,
    baselineMonthlyCostRaw: w.baselineMonthlyCost,
    baselineMonthlyCost: w.baselineMonthlyCost,
    baselineAnnualCost: w.baselineAnnualCost,
    optimizedMonthlyCostBeforeMeterlineRaw: w.optimizedMonthlyCostBeforeMeterline,
    optimizedMonthlyCostBeforeMeterline: w.optimizedMonthlyCostBeforeMeterline,
    meterlineDiscountMonthlyRaw: w.meterlineDiscountMonthly,
    meterlineDiscountMonthly: w.meterlineDiscountMonthly,
    optimizedMonthlyCostRaw: w.optimizedMonthlyCost,
    optimizedMonthlyCost: w.optimizedMonthlyCost,
    optimizedAnnualCost: w.optimizedAnnualCost,
    monthlySavingsBeforeMeterline: w.monthlySavingsBeforeMeterline,
    monthlySavings: w.monthlySavings,
    annualSavings: w.annualSavings,
    savingsPercentage: w.savingsPercentage,
    breakdownRaw: {
      modelSubstitution: w.breakdown.modelSubstitution,
      intelligentRouting: w.breakdown.intelligentRouting ?? 0,
      promptCaching: w.breakdown.promptCaching,
      batchProcessing: w.breakdown.batchProcessing,
      meterlineDiscount: w.breakdown.meterlineDiscount,
    },
    breakdown: {
      modelSubstitution: w.breakdown.modelSubstitution,
      intelligentRouting: w.breakdown.intelligentRouting ?? 0,
      promptCaching: w.breakdown.promptCaching,
      batchProcessing: w.breakdown.batchProcessing,
      meterlineDiscount: w.breakdown.meterlineDiscount,
    },
    recommendations: w.recommendations,
    skippedReasons: w.skippedReasons,
    alternativeModels: w.alternativeModels.map((alt) => ({
      ...alt,
      tier: alt.tier as PricingRecord["tier"],
    })),
  }));

  return {
    workloadCount: pub.workloadCount,
    totalMonthlyInputTokens: pub.totalMonthlyInputTokens,
    totalMonthlyOutputTokens: pub.totalMonthlyOutputTokens,
    currentMonthlyCost: pub.currentMonthlyCost,
    currentAnnualCost: pub.currentAnnualCost,
    optimizedMonthlyCostBeforeMeterline: pub.optimizedMonthlyCostBeforeMeterline,
    meterlineDiscountAmount: pub.meterlineDiscountAmount,
    optimizedMonthlyCost: pub.optimizedMonthlyCost,
    optimizedAnnualCost: pub.optimizedAnnualCost,
    monthlySavingsBeforeMeterline: pub.monthlySavingsBeforeMeterline,
    monthlySavings: pub.monthlySavings,
    annualSavings: pub.annualSavings,
    savingsPercentage: pub.savingsPercentage,
    breakdown: {
      modelSubstitution: pub.breakdown.modelSubstitution,
      intelligentRouting: pub.breakdown.intelligentRouting ?? 0,
      promptCaching: pub.breakdown.promptCaching,
      batchProcessing: pub.breakdown.batchProcessing,
      meterlineDiscount: pub.breakdown.meterlineDiscount,
    },
    workloads,
    alternativeModels: pub.alternativeModels.map((alt) => ({
      ...alt,
      tier: alt.tier as PricingRecord["tier"],
    })),
    pricingSources: pub.pricingSources.map((src) => ({
      ...src,
      verificationStatus: src.verificationStatus as PricingRecord["verificationStatus"],
    })),
    assumptions: pub.assumptions,
    skippedReasons: pub.skippedReasons,
  };
}

export function PublicReportView({ report, appBaseUrl }: PublicReportViewProps) {
  const displayResult = toDisplayPortfolioResult(report);
  const normalizedBase = appBaseUrl.replace(/\/+$/, "");
  const publicUrl = `${normalizedBase}/reports/${report.public_id}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
      <header className="rounded-2xl border border-border bg-surface p-6 shadow-card space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary-border bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Immutable Public Report
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              AI Cost Optimization Report
            </h1>
            <p className="text-sm text-muted max-w-2xl">
              Shared deterministic savings breakdown based on verified public model rates and
              configurable workload assumptions.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-subtle pt-1">
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck2 className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
                Pricing snapshot: <strong>{report.pricing_snapshot_version}</strong>
              </span>
              {report.published_at && (
                <span>Published: {new Date(report.published_at).toISOString().slice(0, 10)}</span>
              )}
              <span className="font-mono">Ref: {report.public_id.slice(0, 8)}</span>
            </div>
          </div>

          <div className="shrink-0">
            <Link
              href="/optimizer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors"
            >
              Create your own report
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <ShareReportActions
            publicId={report.public_id}
            publicUrl={publicUrl}
            monthlySavings={report.monthly_savings}
            savingsPercentage={report.savings_percentage}
          />
        </div>
      </header>

      <ResultsDashboard result={displayResult} />

      <div className="rounded-2xl border border-primary-border bg-primary-light/50 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-foreground">
            Model your own LLM workloads in 60 seconds
          </h2>
          <p className="text-xs text-muted">
            Run side-by-side provider pricing analysis, prompt caching thresholds, and batch
            eligibility checks for your own engineering stack.
          </p>
        </div>
        <Link
          href="/optimizer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover transition-colors shrink-0"
        >
          Create your own report
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
