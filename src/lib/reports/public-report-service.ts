import "server-only";
import { reportsRepository } from "../repositories/reports-repository";
import {
  publicOptimizationReportSchema,
  type OptimizationReport,
  type PublicOptimizationReport,
} from "../supabase-types";
import { isReportOwner } from "../security/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidReportUuid(publicId: string): boolean {
  return typeof publicId === "string" && UUID_REGEX.test(publicId.trim());
}

/**
 * Explicitly strips every private, internal, session, email, lead, or token field
 * from an optimization report before returning to public pages/APIs/PDFs.
 */
export function sanitizePublicReport(rawReport: unknown): PublicOptimizationReport {
  return publicOptimizationReportSchema.parse(rawReport);
}

/**
 * Fetches an explicitly published report with strict allowlist enforcement.
 * Returns null for invalid UUIDs, missing records, or unpublished reports.
 */
export async function getPublishedReport(
  publicId: string
): Promise<PublicOptimizationReport | null> {
  if (!isValidReportUuid(publicId)) {
    return null;
  }

  const report = await reportsRepository.getPublicReportByPublicId(publicId.trim());
  if (!report) {
    return null;
  }

  return sanitizePublicReport(report);
}

/**
 * Publishes an existing report after verifying anonymous session ownership.
 */
export async function publishOwnedReport(
  publicId: string,
  sessionIdHash: string
) {
  if (!isValidReportUuid(publicId)) {
    return { status: "not_found" as const };
  }
  return reportsRepository.publishReport(publicId.trim(), sessionIdHash);
}

function toSanitizedPdfPayload(report: OptimizationReport): PublicOptimizationReport {
  return sanitizePublicReport({
    public_id: report.public_id,
    workloads: report.workloads,
    optimization_result: report.optimization_result,
    pricing_snapshot_version: report.pricing_snapshot_version,
    current_monthly_cost: Number(report.current_monthly_cost),
    optimized_monthly_cost: Number(report.optimized_monthly_cost),
    monthly_savings: Number(report.monthly_savings),
    annual_savings: Number(report.annual_savings),
    savings_percentage: Number(report.savings_percentage),
    currency: report.currency,
    created_at: report.created_at,
    published_at: report.published_at ?? null,
  });
}

/**
 * Authorizes PDF access: allowed for published reports OR the owning session
 * of an unpublished private report. Returns null for unauthorized or missing IDs.
 */
export async function getAuthorizedReportForPdf(
  publicId: string,
  callerSessionIdHash: string | null
): Promise<{ report: PublicOptimizationReport; isPublished: boolean } | null> {
  if (!isValidReportUuid(publicId)) {
    return null;
  }

  const report = await reportsRepository.getByPublicId(publicId.trim());
  if (!report) {
    return null;
  }

  const isPublished = Boolean(report.is_published);
  if (!isPublished && !isReportOwner(report.session_id_hash, callerSessionIdHash)) {
    return null;
  }

  return {
    report: toSanitizedPdfPayload(report),
    isPublished,
  };
}
