/**
 * Server-only Reports Repository (`optimization_reports`).
 *
 * Security & Integrity:
 * - Enforces Next.js `server-only` isolation.
 * - Uses explicit column allowlists in `getPublicReportByPublicId` so internal
 *   primary keys (`id`), timestamps (`updated_at`), and private relations are never leaked.
 * - Enforces immutability of historical optimization snapshots (updates are blocked).
 */
import "server-only";
import { supabase } from "../supabase-client";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  ImmutableRecordError,
  optimizationReportSchema,
  publicOptimizationReportSchema,
  parseJsonb,
  type OptimizationReport,
  type OptimizationReportRow,
  type PublicOptimizationReport,
} from "../supabase-types";

export type PublishReportResult =
  | { status: "published"; report: OptimizationReport; alreadyPublished: boolean }
  | { status: "not_found" }
  | { status: "forbidden" };

export class IdempotencyConflictError extends Error {
  readonly code = "IDEMPOTENCY_CONFLICT";

  constructor(message = "Payload mismatch: existing report has different content than request") {
    super(message);
    this.name = "IdempotencyConflictError";
  }
}

export interface ReportsRepository {
  getByPublicId(publicId: string): Promise<OptimizationReport | null>;
  getByIdempotencyKey(idempotencyKey: string): Promise<OptimizationReport | null>;
  getBySessionAndIdempotencyKey(
    sessionIdHash: string,
    idempotencyKey: string
  ): Promise<OptimizationReport | null>;
  getPublicReportByPublicId(
    publicId: string
  ): Promise<PublicOptimizationReport | null>;
  publishReport(publicId: string, sessionIdHash: string): Promise<PublishReportResult>;
  list(options?: { limit?: number }): Promise<OptimizationReport[]>;
  create(
    report: Omit<OptimizationReport, "id" | "created_at" | "updated_at">
  ): Promise<OptimizationReport>;
  update(
    id: string,
    updates: Partial<OptimizationReport>
  ): Promise<OptimizationReport | null>;
  delete(id: string): Promise<boolean>;
  getWithLeadCount(
    id: string
  ): Promise<{ report: OptimizationReport | null; leadCount: number }>;
  // Create with database-level atomic idempotency (handles concurrent requests)
  createIdempotent(
    report: Omit<OptimizationReport, "id" | "created_at" | "updated_at">
  ): Promise<{ report: OptimizationReport; isNew: boolean }>;
}

const PUBLIC_REPORT_COLUMNS = [
  "public_id",
  "workloads",
  "optimization_result",
  "pricing_snapshot_version",
  "current_monthly_cost",
  "optimized_monthly_cost",
  "monthly_savings",
  "annual_savings",
  "savings_percentage",
  "currency",
  "created_at",
  "published_at",
].join(", ");

function mapRowToOptimizationReport(
  row: OptimizationReportRow
): OptimizationReport {
  return {
    id: row.id,
    public_id: row.public_id,
    workloads: (parseJsonb(row.workloads) as unknown[]) || [],
    optimization_result:
      (parseJsonb(row.optimization_result) as Record<string, unknown>) || {},
    pricing_snapshot_version: row.pricing_snapshot_version,
    pricing_snapshot:
      (parseJsonb(row.pricing_snapshot) as Record<string, unknown>) || {},
    current_monthly_cost: Number(row.current_monthly_cost),
    optimized_monthly_cost: Number(row.optimized_monthly_cost),
    monthly_savings: Number(row.monthly_savings),
    annual_savings: Number(row.annual_savings),
    savings_percentage: Number(row.savings_percentage),
    currency: row.currency,
    created_at: row.created_at,
    updated_at: row.updated_at,
    idempotency_key: row.idempotency_key ?? null,
    session_id_hash: row.session_id_hash ?? null,
    canonical_workload_fingerprint: row.canonical_workload_fingerprint ?? null,
    pricing_snapshot_fingerprint: row.pricing_snapshot_fingerprint ?? null,
    calculation_engine_version: row.calculation_engine_version ?? "1.0.0",
    is_published: Boolean(row.is_published),
    published_at: row.published_at ?? null,
  };
}

class SupabaseReportsRepository implements ReportsRepository {
  private readonly table = "optimization_reports" as const;

  async getByPublicId(publicId: string): Promise<OptimizationReport | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("public_id", publicId)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve optimization report.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToOptimizationReport(data as OptimizationReportRow);
  }

  async getByIdempotencyKey(idempotencyKey: string): Promise<OptimizationReport | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve optimization report by idempotency key.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToOptimizationReport(data as OptimizationReportRow);
  }

  async getBySessionAndIdempotencyKey(
    sessionIdHash: string,
    idempotencyKey: string
  ): Promise<OptimizationReport | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select("*")
      .eq("session_id_hash", sessionIdHash)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve optimization report by session and idempotency key.",
        error.code
      );
    }

    if (!data) return null;
    return mapRowToOptimizationReport(data as OptimizationReportRow);
  }

  /**
   * Returns only explicitly allowlisted public report fields for published reports.
   * Unpublished reports return null so callers treat them identically to missing (404).
   */
  async getPublicReportByPublicId(
    publicId: string
  ): Promise<PublicOptimizationReport | null> {
    const { data, error } = await supabase
      .from(this.table)
      .select(PUBLIC_REPORT_COLUMNS)
      .eq("public_id", publicId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      throw new DatabaseOperationError(
        "Failed to retrieve public optimization report.",
        error.code
      );
    }

    if (!data) return null;
    const raw = data as unknown as Record<string, unknown>;

    return publicOptimizationReportSchema.parse({
      public_id: raw.public_id,
      workloads: (parseJsonb(raw.workloads) as unknown[]) || [],
      optimization_result:
        (parseJsonb(raw.optimization_result) as Record<string, unknown>) || {},
      pricing_snapshot_version: raw.pricing_snapshot_version,
      current_monthly_cost: Number(raw.current_monthly_cost),
      optimized_monthly_cost: Number(raw.optimized_monthly_cost),
      monthly_savings: Number(raw.monthly_savings),
      annual_savings: Number(raw.annual_savings),
      savings_percentage: Number(raw.savings_percentage),
      currency: raw.currency,
      created_at:
        typeof raw.created_at === "string" ? raw.created_at : undefined,
      published_at:
        typeof raw.published_at === "string" ? raw.published_at : null,
    });
  }

  async publishReport(
    publicId: string,
    sessionIdHash: string
  ): Promise<PublishReportResult> {
    const existing = await this.getByPublicId(publicId);
    if (!existing) {
      return { status: "not_found" };
    }

    if (!existing.session_id_hash || existing.session_id_hash !== sessionIdHash) {
      return { status: "forbidden" };
    }

    if (existing.is_published) {
      return { status: "published", report: existing, alreadyPublished: true };
    }

    const publishedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from(this.table)
      .update({
        is_published: true,
        published_at: publishedAt,
      })
      .eq("public_id", publicId)
      .eq("session_id_hash", sessionIdHash)
      .select()
      .single();

    if (error || !data) {
      throw new DatabaseOperationError(
        "Failed to publish optimization report.",
        error?.code
      );
    }

    return {
      status: "published",
      report: mapRowToOptimizationReport(data as OptimizationReportRow),
      alreadyPublished: false,
    };
  }

  async list(options?: { limit?: number }): Promise<OptimizationReport[]> {
    let query = supabase
      .from(this.table)
      .select("*")
      .order("created_at", { ascending: false });

    if (options?.limit && options.limit > 0) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      throw new DatabaseOperationError(
        "Failed to list optimization reports.",
        error.code
      );
    }

    if (!data) return [];
    return (data as OptimizationReportRow[]).map(mapRowToOptimizationReport);
  }

  async create(
    report: Omit<OptimizationReport, "id" | "created_at" | "updated_at">
  ): Promise<OptimizationReport> {
    const validated = optimizationReportSchema.parse(report);

    const { data, error } = await supabase
      .from(this.table)
      .insert({
        public_id: validated.public_id,
        workloads: validated.workloads,
        optimization_result: validated.optimization_result,
        pricing_snapshot_version: validated.pricing_snapshot_version,
        pricing_snapshot: validated.pricing_snapshot,
        current_monthly_cost: validated.current_monthly_cost,
        optimized_monthly_cost: validated.optimized_monthly_cost,
        monthly_savings: validated.monthly_savings,
        annual_savings: validated.annual_savings,
        savings_percentage: validated.savings_percentage,
        currency: validated.currency,
        idempotency_key: validated.idempotency_key ?? null,
        session_id_hash: validated.session_id_hash ?? null,
        canonical_workload_fingerprint: validated.canonical_workload_fingerprint ?? null,
        pricing_snapshot_fingerprint: validated.pricing_snapshot_fingerprint ?? null,
        calculation_engine_version: validated.calculation_engine_version ?? "1.0.0",
        is_published: validated.is_published ?? false,
        published_at: validated.published_at ?? null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateRecordError(
          "An optimization report with this identifier already exists."
        );
      }
      throw new DatabaseOperationError(
        `Failed to create optimization report: ${error.message}`,
        error.code
      );
    }

    if (!data) {
      throw new DatabaseOperationError(
        "Failed to create optimization report: Empty database response."
      );
    }

    return mapRowToOptimizationReport(data as OptimizationReportRow);
  }

  /**
   * Creates a report with database-level atomic idempotency.
   * Scoped by (session_id_hash, idempotency_key) when session_id_hash is provided.
   * Throws IdempotencyConflictError when reused with different payload fingerprints.
   */
  async createIdempotent(
    report: Omit<OptimizationReport, "id" | "created_at" | "updated_at">
  ): Promise<{ report: OptimizationReport; isNew: boolean }> {
    const validated = optimizationReportSchema.parse(report);

    if (!validated.idempotency_key) {
      throw new Error("idempotency_key is required for createIdempotent");
    }

    const idempotencyKey = validated.idempotency_key;
    const sessionIdHash = validated.session_id_hash ?? null;

    const assertPayloadMatches = (existingReport: OptimizationReport) => {
      if (
        existingReport.canonical_workload_fingerprint !== validated.canonical_workload_fingerprint ||
        existingReport.pricing_snapshot_fingerprint !== validated.pricing_snapshot_fingerprint ||
        existingReport.calculation_engine_version !== validated.calculation_engine_version
      ) {
        throw new IdempotencyConflictError(
          "Payload mismatch: existing report has different content than request"
        );
      }
    };

    const existing = sessionIdHash
      ? await this.getBySessionAndIdempotencyKey(sessionIdHash, idempotencyKey)
      : await this.getByIdempotencyKey(idempotencyKey);

    if (existing) {
      assertPayloadMatches(existing);
      return { report: existing, isNew: false };
    }

    const { data, error } = await supabase
      .from(this.table)
      .insert({
        public_id: validated.public_id,
        workloads: validated.workloads,
        optimization_result: validated.optimization_result,
        pricing_snapshot_version: validated.pricing_snapshot_version,
        pricing_snapshot: validated.pricing_snapshot,
        current_monthly_cost: validated.current_monthly_cost,
        optimized_monthly_cost: validated.optimized_monthly_cost,
        monthly_savings: validated.monthly_savings,
        annual_savings: validated.annual_savings,
        savings_percentage: validated.savings_percentage,
        currency: validated.currency,
        idempotency_key: idempotencyKey,
        session_id_hash: sessionIdHash,
        canonical_workload_fingerprint: validated.canonical_workload_fingerprint ?? null,
        pricing_snapshot_fingerprint: validated.pricing_snapshot_fingerprint ?? null,
        calculation_engine_version: validated.calculation_engine_version ?? "1.0.0",
        is_published: validated.is_published ?? false,
        published_at: validated.published_at ?? null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        const concurrent = sessionIdHash
          ? await this.getBySessionAndIdempotencyKey(sessionIdHash, idempotencyKey)
          : await this.getByIdempotencyKey(idempotencyKey);

        if (!concurrent) {
          throw new DatabaseOperationError(
            "Concurrent report creation conflict but report not found",
            error.code
          );
        }
        assertPayloadMatches(concurrent);
        return { report: concurrent, isNew: false };
      }
      throw new DatabaseOperationError(
        `Failed to create optimization report: ${error.message}`,
        error.code
      );
    }

    if (!data) {
      throw new DatabaseOperationError(
        "Failed to create optimization report: Empty database response."
      );
    }

    return { report: mapRowToOptimizationReport(data as OptimizationReportRow), isNew: true };
  }

  /**
   * Report snapshots are immutable once created and cannot be silently overwritten.
   */
  async update(): Promise<OptimizationReport | null> {
    throw new ImmutableRecordError(
      "Optimization report snapshots are immutable and cannot be overwritten. Create a new report instead."
    );
  }

  async delete(id: string): Promise<boolean> {
    const { error } = await supabase.from(this.table).delete().eq("id", id);

    if (error) {
      throw new DatabaseOperationError(
        "Failed to delete optimization report.",
        error.code
      );
    }

    return true;
  }

  async getWithLeadCount(
    id: string
  ): Promise<{ report: OptimizationReport | null; leadCount: number }> {
    const { data, error: reportError } = await supabase
      .from(this.table)
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (reportError) {
      throw new DatabaseOperationError(
        "Failed to retrieve optimization report.",
        reportError.code
      );
    }

    if (!data) return { leadCount: 0, report: null };
    const report = mapRowToOptimizationReport(data as OptimizationReportRow);

    const { count, error: countError } = await supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .eq("report_id", id);

    if (countError) {
      throw new DatabaseOperationError(
        "Failed to count report leads.",
        countError.code
      );
    }

    return { leadCount: count ?? 0, report };
  }
}

export const reportsRepository: ReportsRepository =
  new SupabaseReportsRepository();

export type { SupabaseReportsRepository };
