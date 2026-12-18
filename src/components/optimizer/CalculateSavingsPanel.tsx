"use client";

import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Save,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { costFormSchemaWithValidation, type CostFormSchema } from "../../forms/cost-form.schema";
import type { PortfolioOptimizationResult } from "../../lib/cost-engine/optimizer";
import { Button } from "../ui/Button";
import {
  clearPendingOperation,
  findMatchingPendingOperation,
  generateServerOperationId,
  storePendingOperation,
} from "../../lib/security/operation-ids";

const ResultsDashboard = dynamic(
  () => import("../results/ResultsDashboard").then((mod) => mod.ResultsDashboard)
);
const LeadCaptureForm = dynamic(
  () => import("../results/LeadCaptureForm").then((mod) => mod.LeadCaptureForm)
);
const PriceAlertForm = dynamic(
  () => import("../alerts/PriceAlertForm").then((mod) => mod.PriceAlertForm)
);
const ShareReportActions = dynamic(
  () => import("../reports/ShareReportActions").then((mod) => mod.ShareReportActions)
);

export interface CalculateSavingsPanelProps {
  workloads: CostFormSchema[];
}

export function CalculateSavingsPanel({ workloads }: CalculateSavingsPanelProps) {
  const [result, setResult] = useState<PortfolioOptimizationResult | null>(null);
  const [calculatedSignature, setCalculatedSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingOperationId, setPendingOperationId] = useState<string | null>(null);
  const [savedReport, setSavedReport] = useState<{ publicId: string; createdAt: string } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [publishConsent, setPublishConsent] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedReport, setPublishedReport] = useState<{
    publicUrl: string;
    publicPath: string;
    publishedAt: string;
  } | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const leadSectionRef = useRef<HTMLDivElement | null>(null);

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
      setSavedReport(null);
      setSaveError(null);
      setPendingOperationId(null);
      setPublishConsent(false);
      setPublishedReport(null);
      setPublishError(null);
    }
  }, [calculatedSignature, workloadsSignature]);

  // Restore any interrupted pending operation ID for identical workloads across page reloads
  useEffect(() => {
    if (validWorkloads.length === 0) {
      setPendingOperationId(null);
      return;
    }
    const existingPendingId = findMatchingPendingOperation({
      workloads: validWorkloads,
    });
    setPendingOperationId(existingPendingId);
  }, [validWorkloads, workloadsSignature]);

  const handleCalculateSavings = async () => {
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
      const { optimizePortfolio } = await import("../../lib/cost-engine/optimizer");
      const portfolioResult = optimizePortfolio(validWorkloads);
      setResult(portfolioResult);
      setCalculatedSignature(workloadsSignature);
      setSavedReport(null);
      setSaveError(null);
      setPublishConsent(false);
      setPublishedReport(null);
      setPublishError(null);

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

  const saveReportAndReturnId = async (): Promise<string | null> => {
    if (savedReport) {
      return savedReport.publicId;
    }

    if (isSaving) {
      return null;
    }

    if (!result || calculatedSignature !== workloadsSignature) {
      setSaveError("No valid calculation to save. Please recalculate savings.");
      return null;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      const existingPending =
        pendingOperationId ??
        findMatchingPendingOperation({ workloads: validWorkloads });
      const operationId = existingPending ?? generateServerOperationId();

      if (!existingPending) {
        storePendingOperation(operationId, {
          idempotencyKey: operationId,
          workloads: validWorkloads,
          createdAt: new Date().toISOString(),
        });
        setPendingOperationId(operationId);
      }

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workloads: validWorkloads,
          idempotencyKey: operationId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          // Operation ID collided with different payload — discard stale key
          clearPendingOperation(operationId);
          setPendingOperationId(null);
        }
        throw new Error(data.error || "Failed to save report");
      }

      clearPendingOperation(operationId);
      setPendingOperationId(null);
      setSavedReport({
        publicId: data.publicId,
        createdAt: data.createdAt,
      });
      return String(data.publicId);
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Unable to save report. Please try again."
      );
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveReport = async () => {
    await saveReportAndReturnId();
  };

  const handlePublishReport = async () => {
    if (!savedReport || !publishConsent || isPublishing) return;

    setIsPublishing(true);
    setPublishError(null);

    try {
      const response = await fetch(
        `/api/reports/${encodeURIComponent(savedReport.publicId)}/publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );

      const data = (await response.json().catch(() => ({}))) as {
        publicUrl?: string;
        publicPath?: string;
        publishedAt?: string;
        error?: string;
      };

      if (!response.ok || !data.publicPath) {
        throw new Error(data.error || "Unable to publish report link.");
      }

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const resolvedUrl =
        data.publicUrl && !data.publicUrl.includes("localhost")
          ? data.publicUrl
          : origin
            ? `${origin}${data.publicPath}`
            : data.publicPath;

      setPublishedReport({
        publicPath: data.publicPath,
        publicUrl: resolvedUrl,
        publishedAt: data.publishedAt ?? new Date().toISOString(),
      });
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Failed to publish report."
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const activeResult =
    result !== null && calculatedSignature === workloadsSignature ? result : null;

  const showSaveButton = activeResult && !savedReport;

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

        {/* Save Report Section */}
        {showSaveButton && (
          <div className="border-t border-border pt-4 space-y-3">
            <div className="text-xs text-muted text-center">
              Saving stores: workload configurations, optimization results, pricing snapshot, and financial summary.
              No credentials, AI descriptions, or personal data are stored.
            </div>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={handleSaveReport}
              disabled={isSaving}
              className="w-full"
              aria-describedby="save-report-description"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving Report…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Report
                </>
              )}
            </Button>
            {saveError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                  <span>{saveError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSaveError(null)}
                  className="rounded p-0.5 text-red-700 hover:bg-red-100 cursor-pointer"
                  aria-label="Dismiss save error"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <p id="save-report-description" className="text-xs text-muted text-center">
              Creates an immutable cost optimization snapshot with a public reference ID.
            </p>
          </div>
        )}

        {savedReport && (
          <div className="border-t border-border pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-savings">
                  <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Private report saved successfully</span>
                </div>
                <div className="text-xs text-muted font-mono break-all">
                  ID: {savedReport.publicId} · Created: {new Date(savedReport.createdAt).toLocaleString()}
                </div>
              </div>

              <a
                href={`/api/reports/${encodeURIComponent(savedReport.publicId)}/pdf`}
                download={`tokenwise-report-${savedReport.publicId.slice(0, 8)}.pdf`}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-foreground hover:bg-surface-muted transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Download PDF
              </a>
            </div>

            {!publishedReport ? (
              <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Optional: Publish & Share Public Report</span>
                </div>
                <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishConsent}
                    onChange={(e) => setPublishConsent(e.target.checked)}
                    disabled={isPublishing}
                    className="mt-0.5 h-4 w-4 rounded border-border-strong text-primary focus:ring-primary"
                  />
                  <span>
                    I want to publish a read-only public link for this financial snapshot. Email
                    addresses, company names, and session details are never included.
                  </span>
                </label>

                {publishError && (
                  <p role="alert" className="text-xs font-medium text-error">
                    {publishError}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!publishConsent || isPublishing}
                    onClick={handlePublishReport}
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        Publishing…
                      </>
                    ) : (
                      <>
                        <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                        Publish Public Link
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-savings-border bg-savings-bg/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-savings">
                    Public report published
                  </span>
                  <Link
                    href={publishedReport.publicPath}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Open public report
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                {activeResult && (
                  <ShareReportActions
                    publicId={savedReport.publicId}
                    publicUrl={publishedReport.publicUrl}
                    monthlySavings={activeResult.monthlySavings}
                    savingsPercentage={activeResult.savingsPercentage}
                  />
                )}
              </div>
            )}

            <p className="text-[11px] text-subtle text-center">
              Saved snapshots remain immutable. Modifying workloads creates a separate report when saved.
            </p>
          </div>
        )}
      </div>

      {activeResult && (
        <>
          <div ref={resultsRef} tabIndex={-1} className="scroll-mt-20 focus:outline-none">
            <ResultsDashboard
              result={activeResult}
              reportPublicId={savedReport?.publicId ?? null}
              onRequestConsultation={() =>
                leadSectionRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" })
              }
            />
          </div>

          <div ref={leadSectionRef} className="scroll-mt-20 space-y-6">
            <LeadCaptureForm
              reportPublicId={savedReport?.publicId ?? null}
              onEnsureSavedReport={saveReportAndReturnId}
            />

            {activeResult.monthlySavings >= 50 && (
              <PriceAlertForm
                reportPublicId={savedReport?.publicId ?? null}
                defaultProviders={Array.from(
                  new Set(activeResult.workloads.map((w) => w.workload.provider))
                )}
                defaultModels={Array.from(
                  new Set(activeResult.workloads.map((w) => w.workload.model))
                )}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
