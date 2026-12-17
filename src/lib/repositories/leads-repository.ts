/**
 * Server-only Leads Repository (`leads`).
 *
 * Security & Integrity:
 * - Enforces Next.js `server-only` isolation.
 * - Normalizes email addresses (`trim().toLowerCase()`) consistently before queries/inserts.
 * - Relies on PostgreSQL unique constraints (`uq_leads_report_email_lower`) to prevent
 *   race-condition duplicates under concurrent submissions (`23505` -> `DuplicateRecordError`).
 */
import "server-only";
import { supabase } from "../supabase-client";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  leadSchema,
  normalizeEmail,
  type Lead,
  type LeadRow,
} from "../supabase-types";

export interface LeadsRepository {
  getByReportId(reportId: string): Promise<Lead[]>;
  getById(id: string): Promise<Lead | null>;
  create(lead: Omit<Lead, "id" | "createdAt" | "updatedAt">): Promise<Lead>;
  update(id: string, updates: Partial<Lead>): Promise<Lead | null>;
  delete(id: string): Promise<boolean>;
  existsByEmail(email: string, reportId: string): Promise<boolean>;
  getCountByReportId(reportId: string): Promise<number>;
}

function mapRowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    reportId: row.report_id,
    email: row.email,
    companyName: row.company_name,
    role: row.role,
    monthlySpendBand: row.monthly_spend_band,
    marketingConsent: row.marketing_consent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class SupabaseLeadsRepository implements LeadsRepository {
  private readonly table = "leads" as const;

  async getByReportId(reportId: string): Promise<Lead[]> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("report_id", reportId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new DatabaseOperationError("Failed to fetch leads for report.", error.code);
    }

    if (!data) return [];
    return (data as LeadRow[]).map(mapRowToLead);
  }

  async getById(id: string): Promise<Lead | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError("Failed to fetch lead.", error.code);
    }

    if (!data) return null;
    return mapRowToLead(data as LeadRow);
  }

  async create(
    lead: Omit<Lead, "id" | "createdAt" | "updatedAt">
  ): Promise<Lead> {
    const validated = leadSchema.parse({
      ...lead,
      email: normalizeEmail(lead.email),
    });

    const { data, error } = await supabase
      .from(this.table)
      .insert({
        report_id: validated.reportId,
        email: validated.email,
        company_name: validated.companyName ?? null,
        role: validated.role ?? null,
        monthly_spend_band: validated.monthlySpendBand ?? null,
        marketing_consent: validated.marketingConsent ?? false,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateRecordError(
          "A lead with this email has already been submitted for this report."
        );
      }
      throw new DatabaseOperationError(
        `Failed to create lead: ${error.message}`,
        error.code
      );
    }

    if (!data) {
      throw new DatabaseOperationError("Failed to create lead: Empty database response.");
    }

    return mapRowToLead(data as LeadRow);
  }

  async update(id: string, updates: Partial<Lead>): Promise<Lead | null> {
    const updateData: {
      company_name?: string | null;
      role?: string | null;
      monthly_spend_band?: Lead["monthlySpendBand"];
      marketing_consent?: boolean;
    } = {};

    if (updates.companyName !== undefined) {
      updateData.company_name = updates.companyName;
    }
    if (updates.role !== undefined) {
      updateData.role = updates.role;
    }
    if (updates.monthlySpendBand !== undefined) {
      updateData.monthly_spend_band = updates.monthlySpendBand;
    }
    if (updates.marketingConsent !== undefined) {
      updateData.marketing_consent = updates.marketingConsent;
    }

    const { data, error } = await supabase
      .from(this.table)
      .update(updateData)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError("Failed to update lead.", error.code);
    }

    if (!data) return null;
    return mapRowToLead(data as LeadRow);
  }

  async delete(id: string): Promise<boolean> {
    const { error } = await supabase.from(this.table).delete().eq("id", id);

    if (error) {
      throw new DatabaseOperationError("Failed to delete lead.", error.code);
    }

    return true;
  }

  async existsByEmail(email: string, reportId: string): Promise<boolean> {
    const normalized = normalizeEmail(email);
    const { count, error } = await supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("email", normalized)
      .eq("report_id", reportId);

    if (error) {
      throw new DatabaseOperationError("Failed to check duplicate lead.", error.code);
    }

    return (count ?? 0) > 0;
  }

  async getCountByReportId(reportId: string): Promise<number> {
    const { count, error } = await supabase
      .from(this.table)
      .select("*", { count: "exact", head: true })
      .eq("report_id", reportId);

    if (error) {
      throw new DatabaseOperationError("Failed to count leads.", error.code);
    }

    return count ?? 0;
  }
}

export const leadsRepository: LeadsRepository = new SupabaseLeadsRepository();

export type { SupabaseLeadsRepository };
