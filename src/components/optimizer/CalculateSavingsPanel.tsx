"use client";

import { AlertCircle, Calculator, CheckCircle2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  costFormSchemaWithValidation,
  type CostFormSchema,
} from "../../forms/cost-form.schema";
import {
  optimizePortfolio,
  type PortfolioOptimizationResult,
} from "../../lib/cost-engine/optimizer";
import { ResultsDashboard } from "../results/ResultsDashboard";
import { Button } from "../ui/Button";

export interface CalculateSavingsPanelProps {
  workloads: CostFormSchema[];
}

export function CalculateSavingsPanel({ workloads }: CalculateSavingsPanelProps) {
  const [result, setResult] = useState<PortfolioOptimizationResult | null>(null);
  const [calculatedSignature, setCalculatedSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const workloadsSignature = useMemo(() => JSON.stringify(workloads), [workloads]);

  const validWorkloads = useMemo(() => {
    return workloads.filter(
      (item) => costFormSchemaWithValidation.safeParse(item).success
    );
  }, [workloads]);

  const hasValidWorkloads = validWorkloads.length > 0 && validWorkloads.length === workloads.length;

  // Invalidate stale results whenever workloads are added, edited, duplicated, removed, or reset
  useEffect(() => {
    if (calculatedSignature !== null && calculatedSignature !== workloadsSignature) {
      setResult(null);
      setCalculatedSignature(null);
      setError(null);
    }
  }, [calculatedSignature, workloadsSignature]);

  const handleCalculateSavings = () => {
    setError(null);

    if (workloads.length === 0) {
      setError("Add at least one workload before calculating savings.");
      return;
    }

    if (!hasValidWorkloads) {
      setError("One or more configured workloads failed schema validation.");
      return;
    }

    setIsCalculating(true);
    try {
      const portfolioResult = optimizePortfolio(validWorkloads);
      setResult(portfolioResult);
      setCalculatedSignature(workloadsSignature);

      window.requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView?.({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (err) {
      setResult(null);
      setCalculatedSignature(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate cost optimization for the configured workloads."
      );
    } finally {
      setIsCalculating(false);
    }
  };

  const activeResult =
    result !== null && calculatedSignature === workloadsSignature ? result : null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-3">
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleCalculateSavings}
          disabled={!hasValidWorkloads || isCalculating}
          className="w-full"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          {isCalculating ? "Calculating Savings…" : "Calculate Savings"}
        </Button>

        {workloads.length === 0 ? (
          <p className="text-xs text-muted text-center">
            Add at least one valid workload above to enable cost calculation.
          </p>
        ) : !hasValidWorkloads ? (
          <p role="alert" className="text-xs font-medium text-error text-center">
            One or more saved workloads use an unsupported model. Select a supported model
            above before calculating savings.
          </p>
        ) : activeResult ? (
          <p className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-savings">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Calculated across {activeResult.workloadCount}{" "}
            {activeResult.workloadCount === 1 ? "workload" : "workloads"}.
          </p>
        ) : (
          <p className="text-xs text-muted text-center">
            Run deterministic cost analysis across your configured workloads.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded p-0.5 text-red-700 hover:bg-red-100 cursor-pointer"
              aria-label="Dismiss calculation error"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {activeResult && (
        <div ref={resultsRef} tabIndex={-1} className="scroll-mt-20 focus:outline-none">
          <ResultsDashboard result={activeResult} />
        </div>
      )}
    </div>
  );
}
