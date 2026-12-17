/**
 * Server-only Email Deliveries Repository (`email_deliveries`).
 *
 * Security & Integrity:
 * - Enforces Next.js `server-only` isolation.
 * - Preserves unique `idempotency_key` at DB level (`23505` -> `DuplicateRecordError`).
 * - Provides idempotent insert-or-fetch via `createIdempotent` for safe retry workers.
 */
import "server-only";
import { supabase } from "../supabase-client";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  emailDeliverySchema,
  type EmailDelivery,
  type EmailDeliveryRow,
  type EmailDeliveryStatus,
} from "../supabase-types";

export interface EmailDeliveriesRepository {
  getByLeadId(leadId: string): Promise<EmailDelivery[]>;
  getByReportId(reportId: string): Promise<EmailDelivery[]>;
  getById(id: string): Promise<EmailDelivery | null>;
  getByIdempotencyKey(key: string): Promise<EmailDelivery | null>;
  create(
    delivery: Omit<EmailDelivery, "id" | "createdAt" | "sentAt">
  ): Promise<EmailDelivery>;
  createIdempotent(
    delivery: Omit<EmailDelivery, "id" | "createdAt" | "sentAt">
  ): Promise<{ delivery: EmailDelivery; created: boolean }>;
  updateStatus(
    id: string,
    status: EmailDeliveryStatus,
    providerMessageId?: string,
    sanitizedErrorCode?: string
  ): Promise<EmailDelivery | null>;
  existsByIdempotencyKey(key: string): Promise<boolean>;
  getCountByStatus(status: EmailDeliveryStatus): Promise<number>;
}

function mapRowToEmailDelivery(row: EmailDeliveryRow): EmailDelivery {
  return {
    id: row.id,
    leadId: row.lead_id,
    reportId: row.report_id,
    providerMessageId: row.provider_message_id,
    deliveryStatus: row.delivery_status,
    idempotencyKey: row.idempotency_key,
    attemptCount: Number(row.attempt_count),
    sanitizedErrorCode: row.sanitized_error_code,
    createdAt: row.created_at,
    sentAt: row.sent_at,
  };
}

class SupabaseEmailDeliveriesRepository implements EmailDeliveriesRepository {
  private readonly table = "email_deliveries" as const;

  async getByLeadId(leadId: string): Promise<EmailDelivery[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve email deliveries for lead.",
        error.code
      );
    }

    if (!data) return [];
    return (data as EmailDeliveryRow[]).map(mapRowToEmailDelivery);
  }

  async getByReportId(reportId: string): Promise<EmailDelivery[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("report_id", reportId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve email deliveries for report.",
        error.code
      );
    }

    if (!data) return [];
    return (data as EmailDeliveryRow[]).map(mapRowToEmailDelivery);
  }

  async getById(id: string): Promise<EmailDelivery | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve email delivery record.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToEmailDelivery(data as EmailDeliveryRow);
  }

  async getByIdempotencyKey(key: string): Promise<EmailDelivery | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("idempotency_key", key.trim())
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to look up email delivery by idempotency key.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToEmailDelivery(data as EmailDeliveryRow);
  }

  async create(
    delivery: Omit<EmailDelivery, "id" | "createdAt" | "sentAt">
  ): Promise<EmailDelivery> {
    const validated = emailDeliverySchema.parse(delivery);

    const { data, error } = await supabase
      .from(this.table)
      .insert({
        lead_id: validated.leadId ?? null,
        report_id: validated.reportId ?? null,
        provider_message_id: validated.providerMessageId ?? null,
        delivery_status: validated.deliveryStatus,
        idempotency_key: validated.idempotencyKey,
        attempt_count: validated.attemptCount,
        sanitized_error_code: validated.sanitizedErrorCode ?? null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateRecordError(
          "An email delivery with this idempotency key already exists."
        );
      }
      throw new DatabaseOperationError(
        `Failed to create email delivery record: ${error.message}`,
        error.code
      );
    }

    if (!data) {
      throw new DatabaseOperationError(
        "Failed to create email delivery record: Empty database response."
      );
    }

    return mapRowToEmailDelivery(data as EmailDeliveryRow);
  }

  async createIdempotent(
    delivery: Omit<EmailDelivery, "id" | "createdAt" | "sentAt">
  ): Promise<{ delivery: EmailDelivery; created: boolean }> {
    try {
      const created = await this.create(delivery);
      return { delivery: created, created: true };
    } catch (err) {
      if (err instanceof DuplicateRecordError) {
        const existing = await this.getByIdempotencyKey(delivery.idempotencyKey);
        if (existing) {
          return { delivery: existing, created: false };
        }
      }
      throw err;
    }
  }

  async updateStatus(
    id: string,
    status: EmailDeliveryStatus,
    providerMessageId?: string,
    sanitizedErrorCode?: string
  ): Promise<EmailDelivery | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const nextAttemptCount = existing.attemptCount + 1;
    const updateData: {
      delivery_status: EmailDeliveryStatus;
      attempt_count: number;
      provider_message_id?: string | null;
      sanitized_error_code?: string | null;
      sent_at?: string | null;
    } = {
      delivery_status: status,
      attempt_count: nextAttemptCount,
    };

    if (providerMessageId !== undefined) {
      updateData.provider_message_id = providerMessageId;
    }
    if (sanitizedErrorCode !== undefined) {
      updateData.sanitized_error_code = sanitizedErrorCode;
    }
    if (status === "sent" || status === "delivered") {
      updateData.sent_at = existing.sentAt ?? new Date().toISOString();
    }

    const { data, error } = await supabase
      .from(this.table)
      .update(updateData)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to update email delivery status.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToEmailDelivery(data as EmailDeliveryRow);
  }

  async existsByIdempotencyKey(key: string): Promise<boolean> {
    const { count, error } = await supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("idempotency_key", key.trim());

    if (error) {
      throw new DatabaseOperationError(
        "Failed to verify email delivery idempotency key.",
        error.code
      );
    }

    return (count ?? 0) > 0;
  }

  async getCountByStatus(status: EmailDeliveryStatus): Promise<number> {
    const { count, error } = await supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("delivery_status", status);

    if (error) {
      throw new DatabaseOperationError(
        "Failed to count email deliveries by status.",
        error.code
      );
    }

    return count ?? 0;
  }
}

export const emailDeliveriesRepository: EmailDeliveriesRepository =
  new SupabaseEmailDeliveriesRepository();

export type { SupabaseEmailDeliveriesRepository };
