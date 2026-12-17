/**
 * Server-only Price Alert Subscriptions Repository (`price_alert_subscriptions`).
 *
 * Security & Integrity:
 * - Enforces Next.js `server-only` isolation.
 * - Normalizes email addresses (`trim().toLowerCase()`) before lookups and inserts.
 * - Correctly scopes nullable `report_id` (`IS NULL` for global alerts vs `= report_id`).
 * - Translates concurrent unique index violations (`23505`) into `DuplicateRecordError`.
 */
import "server-only";
import { supabase } from "../supabase-client";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  normalizeEmail,
  parseJsonb,
  priceAlertSubscriptionSchema,
  type PriceAlertSubscription,
  type PriceAlertSubscriptionRow,
  type SubscriptionStatus,
} from "../supabase-types";

export interface PriceAlertSubscriptionsRepository {
  getByReportId(reportId?: string | null): Promise<PriceAlertSubscription[]>;
  getById(id: string): Promise<PriceAlertSubscription | null>;
  create(
    subscription: Omit<
      PriceAlertSubscription,
      "id" | "createdAt" | "updatedAt"
    >
  ): Promise<PriceAlertSubscription>;
  update(
    id: string,
    updates: Partial<PriceAlertSubscription>
  ): Promise<PriceAlertSubscription | null>;
  delete(id: string): Promise<boolean>;
  getByEmail(
    email: string,
    reportId?: string | null
  ): Promise<PriceAlertSubscription | null>;
  existsByEmail(email: string, reportId?: string | null): Promise<boolean>;
  getCountByReportId(reportId: string): Promise<number>;
  updateStatus(
    id: string,
    status: SubscriptionStatus
  ): Promise<PriceAlertSubscription | null>;
  getByUnsubscribeTokenHash(
    tokenHash: string
  ): Promise<PriceAlertSubscription | null>;
  unsubscribeByTokenHash(
    tokenHash: string
  ): Promise<"unsubscribed" | "already_unsubscribed" | "not_found">;
}

function mapRowToSubscription(
  row: PriceAlertSubscriptionRow
): PriceAlertSubscription {
  return {
    id: row.id,
    reportId: row.report_id,
    email: row.email,
    providerPreferences: (parseJsonb(row.provider_preferences) as string[]) || [],
    modelPreferences: (parseJsonb(row.model_preferences) as string[]) || [],
    status: row.status,
    consentAt: row.consent_at,
    unsubscribeTokenHash: row.unsubscribe_token_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class SupabasePriceAlertSubscriptionsRepository
  implements PriceAlertSubscriptionsRepository
{
  private readonly table = "price_alert_subscriptions" as const;

  async getByReportId(
    reportId?: string | null
  ): Promise<PriceAlertSubscription[]> {
    let query = supabase.from(this.table).select("*");

    if (reportId) {
      query = query.eq("report_id", reportId);
    } else {
      query = query.is("report_id", null);
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve price alert subscriptions.",
        error.code
      );
    }

    if (!data) return [];
    return (data as PriceAlertSubscriptionRow[]).map(mapRowToSubscription);
  }

  async getById(id: string): Promise<PriceAlertSubscription | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve price alert subscription.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async create(
    subscription: Omit<
      PriceAlertSubscription,
      "id" | "createdAt" | "updatedAt"
    >
  ): Promise<PriceAlertSubscription> {
    const validated = priceAlertSubscriptionSchema.parse({
      ...subscription,
      reportId: subscription.reportId ?? null,
      email: normalizeEmail(subscription.email),
    });

    const { data, error } = await supabase
      .from(this.table)
      .insert({
        report_id: validated.reportId ?? null,
        email: validated.email,
        provider_preferences: validated.providerPreferences,
        model_preferences: validated.modelPreferences,
        status: validated.status,
        consent_at: validated.consentAt,
        unsubscribe_token_hash: validated.unsubscribeTokenHash,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateRecordError(
          "A price alert subscription already exists for this email and scope."
        );
      }
      throw new DatabaseOperationError(
        `Failed to create price alert subscription: ${error.message}`,
        error.code
      );
    }

    if (!data) {
      throw new DatabaseOperationError(
        "Failed to create price alert subscription: Empty database response."
      );
    }

    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async update(
    id: string,
    updates: Partial<PriceAlertSubscription>
  ): Promise<PriceAlertSubscription | null> {
    const updateData: {
      provider_preferences?: string[];
      model_preferences?: string[];
      status?: SubscriptionStatus;
      consent_at?: string;
    } = {};

    if (updates.providerPreferences !== undefined) {
      updateData.provider_preferences = updates.providerPreferences;
    }
    if (updates.modelPreferences !== undefined) {
      updateData.model_preferences = updates.modelPreferences;
    }
    if (updates.status !== undefined) {
      updateData.status = updates.status;
    }
    if (updates.consentAt !== undefined) {
      updateData.consent_at = updates.consentAt;
    }

    const { data, error } = await supabase
      .from(this.table)
      .update(updateData)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to update price alert subscription.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async delete(id: string): Promise<boolean> {
    const { error } = await supabase.from(this.table).delete().eq("id", id);

    if (error) {
      throw new DatabaseOperationError(
        "Failed to delete price alert subscription.",
        error.code
      );
    }

    return true;
  }

  async getByEmail(
    email: string,
    reportId?: string | null
  ): Promise<PriceAlertSubscription | null> {
    const normalized = normalizeEmail(email);
    let query = supabase.from(this.table).select("*").eq("email", normalized);

    if (reportId) {
      query = query.eq("report_id", reportId);
    } else {
      query = query.is("report_id", null);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve price alert subscription by email.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async existsByEmail(
    email: string,
    reportId?: string | null
  ): Promise<boolean> {
    const normalized = normalizeEmail(email);
    let query = supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("email", normalized);

    if (reportId) {
      query = query.eq("report_id", reportId);
    } else {
      query = query.is("report_id", null);
    }

    const { count, error } = await query;

    if (error) {
      throw new DatabaseOperationError(
        "Failed to check subscription uniqueness.",
        error.code
      );
    }

    return (count ?? 0) > 0;
  }

  async getCountByReportId(reportId: string): Promise<number> {
    const { count, error } = await supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("report_id", reportId);

    if (error) {
      throw new DatabaseOperationError(
        "Failed to count price alert subscriptions.",
        error.code
      );
    }

    return count ?? 0;
  }

  async updateStatus(
    id: string,
    status: SubscriptionStatus
  ): Promise<PriceAlertSubscription | null> {
    const { data, error } = await supabase
      .from(this.table)
      .update({ status })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to update subscription status.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async getByUnsubscribeTokenHash(
    tokenHash: string
  ): Promise<PriceAlertSubscription | null> {
    const normalizedHash = tokenHash.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(normalizedHash)) {
      return null;
    }

    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("unsubscribe_token_hash", normalizedHash)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to look up price alert subscription.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToSubscription(data as PriceAlertSubscriptionRow);
  }

  async unsubscribeByTokenHash(
    tokenHash: string
  ): Promise<"unsubscribed" | "already_unsubscribed" | "not_found"> {
    const existing = await this.getByUnsubscribeTokenHash(tokenHash);
    if (!existing || !existing.id) {
      return "not_found";
    }

    if (existing.status === "unsubscribed") {
      return "already_unsubscribed";
    }

    await this.updateStatus(existing.id, "unsubscribed");
    return "unsubscribed";
  }
}

export const priceAlertSubscriptionsRepository: PriceAlertSubscriptionsRepository =
  new SupabasePriceAlertSubscriptionsRepository();

export type { SupabasePriceAlertSubscriptionsRepository };
