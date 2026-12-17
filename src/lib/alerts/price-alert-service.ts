import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { priceAlertSubscriptionsRepository } from "../repositories/price-alert-subscriptions-repository";
import { reportsRepository } from "../repositories/reports-repository";
import { normalizeEmail } from "../supabase-types";
import type { PricingRecord } from "../pricing/types";

export interface SubscribePriceAlertInput {
  email: string;
  consent: boolean;
  providerPreferences?: string[];
  modelPreferences?: string[];
  reportPublicId?: string | null;
}

export interface SubscribePriceAlertResult {
  subscriptionId: string;
  status: "active";
  unsubscribePath: string;
  automatedMonitoringActive: boolean;
}

export function generateUnsubscribeToken(): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashUnsubscribeToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashUnsubscribeToken(rawToken: string): string {
  return createHash("sha256").update(rawToken.trim()).digest("hex");
}

export async function subscribeToPriceAlerts(
  input: SubscribePriceAlertInput
): Promise<SubscribePriceAlertResult> {
  if (!input.consent) {
    throw new Error("Explicit consent is required to subscribe to price alerts.");
  }

  const normalized = normalizeEmail(input.email);
  let resolvedReportId: string | null = null;

  if (input.reportPublicId) {
    const report = await reportsRepository.getByPublicId(input.reportPublicId);
    if (!report || !report.id) {
      throw new Error("Referenced report was not found.");
    }
    resolvedReportId = report.id;
  }

  const providerPreferences = Array.from(
    new Set((input.providerPreferences ?? []).map((p) => p.trim()).filter(Boolean))
  );
  const modelPreferences = Array.from(
    new Set((input.modelPreferences ?? []).map((m) => m.trim()).filter(Boolean))
  );

  const { rawToken, tokenHash } = generateUnsubscribeToken();

  const created = await priceAlertSubscriptionsRepository.create({
    reportId: resolvedReportId,
    email: normalized,
    providerPreferences,
    modelPreferences,
    status: "active",
    consentAt: new Date().toISOString(),
    unsubscribeTokenHash: tokenHash,
  });

  // Never store raw token in DB; return opaque path for transactional confirmation only
  return {
    subscriptionId: created.id ?? "",
    status: "active",
    unsubscribePath: `/unsubscribe?token=${encodeURIComponent(rawToken)}`,
    automatedMonitoringActive: false,
  };
}

export async function unsubscribePriceAlertByToken(
  rawToken: string
): Promise<"unsubscribed" | "already_unsubscribed" | "not_found"> {
  if (!rawToken || typeof rawToken !== "string" || !/^[a-f0-9]{64}$/i.test(rawToken.trim())) {
    return "not_found";
  }

  const tokenHash = hashUnsubscribeToken(rawToken);
  return priceAlertSubscriptionsRepository.unsubscribeByTokenHash(tokenHash);
}

export interface PriceChangeComparisonItem {
  modelId: string;
  provider: string;
  previousInputPricePerMillion: number;
  currentInputPricePerMillion: number;
  previousOutputPricePerMillion: number;
  currentOutputPricePerMillion: number;
  direction: "decreased" | "increased";
}

/**
 * Pure deterministic comparator for verified pricing snapshot diffs so alert triggers
 * can deduplicate unchanged rates without claiming live background polling unless scheduled.
 */
export function comparePricingSnapshotsForAlerts(
  previousModels: Record<string, PricingRecord>,
  currentModels: Record<string, PricingRecord>,
  filter?: { providers?: string[]; models?: string[] }
): PriceChangeComparisonItem[] {
  const providerFilter = filter?.providers?.length
    ? new Set(filter.providers.map((p) => p.toLowerCase()))
    : null;
  const modelFilter = filter?.models?.length ? new Set(filter.models) : null;

  const changes: PriceChangeComparisonItem[] = [];

  for (const [modelId, current] of Object.entries(currentModels)) {
    const prev = previousModels[modelId];
    if (!prev) continue;

    if (providerFilter && !providerFilter.has(current.provider.toLowerCase())) {
      continue;
    }
    if (modelFilter && !modelFilter.has(modelId)) {
      continue;
    }

    const inputChanged = prev.inputPricePerMillion !== current.inputPricePerMillion;
    const outputChanged = prev.outputPricePerMillion !== current.outputPricePerMillion;

    if (!inputChanged && !outputChanged) continue;

    const totalPrev = prev.inputPricePerMillion + prev.outputPricePerMillion;
    const totalCurr = current.inputPricePerMillion + current.outputPricePerMillion;

    changes.push({
      modelId,
      provider: current.provider,
      previousInputPricePerMillion: prev.inputPricePerMillion,
      currentInputPricePerMillion: current.inputPricePerMillion,
      previousOutputPricePerMillion: prev.outputPricePerMillion,
      currentOutputPricePerMillion: current.outputPricePerMillion,
      direction: totalCurr < totalPrev ? "decreased" : "increased",
    });
  }

  return changes;
}
