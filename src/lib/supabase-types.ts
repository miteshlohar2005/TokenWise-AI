import { z } from "zod";

export const SPEND_BANDS = [
  "0-100",
  "100-500",
  "500-1000",
  "1000-5000",
  "5000+",
] as const;

export type SpendBand = (typeof SPEND_BANDS)[number];

export const SUBSCRIPTION_STATUSES = [
  "active",
  "paused",
  "unsubscribed",
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const EMAIL_DELIVERY_STATUSES = [
  "pending",
  "sent",
  "delivered",
  "failed",
  "bounced",
  "spam",
] as const;

export type EmailDeliveryStatus = (typeof EMAIL_DELIVERY_STATUSES)[number];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function parseJsonb(value: unknown): unknown {
  if (value === null || value === undefined) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return value;
  }
}

export class DuplicateRecordError extends Error {
  readonly code = "DUPLICATE_RECORD";

  constructor(message: string) {
    super(message);
    this.name = "DuplicateRecordError";
  }
}

export class ImmutableRecordError extends Error {
  readonly code = "IMMUTABLE_RECORD";

  constructor(message: string) {
    super(message);
    this.name = "ImmutableRecordError";
  }
}

export class DatabaseOperationError extends Error {
  readonly code: string;

  constructor(message: string, code = "DATABASE_ERROR") {
    super(message);
    this.name = "DatabaseOperationError";
    this.code = code;
  }
}

export const optimizationReportSchema = z
  .object({
    id: z.string().uuid().optional(),
    public_id: z.string().uuid(),
    workloads: z.array(z.unknown()),
    optimization_result: z.record(z.string(), z.unknown()),
    pricing_snapshot_version: z.string().trim().min(1).max(30),
    pricing_snapshot: z.record(z.string(), z.unknown()),
    current_monthly_cost: z.number().finite().nonnegative(),
    optimized_monthly_cost: z.number().finite().nonnegative(),
    monthly_savings: z.number().finite().nonnegative(),
    annual_savings: z.number().finite().nonnegative(),
    savings_percentage: z.number().finite().min(0).max(100),
    currency: z
      .string()
      .trim()
      .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter uppercase ISO 4217 code"),
    created_at: z.string().optional(),
    updated_at: z.string().optional(),
    idempotency_key: z.string().trim().min(1).max(255).nullable().optional(),
    session_id_hash: z.string().trim().min(1).max(255).nullable().optional(),
    canonical_workload_fingerprint: z.string().trim().min(1).max(255).nullable().optional(),
    pricing_snapshot_fingerprint: z.string().trim().min(1).max(255).nullable().optional(),
    calculation_engine_version: z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+$/).optional(),
    is_published: z.boolean().optional(),
    published_at: z.string().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const baselineCents = Math.round(data.current_monthly_cost * 100);
    const optimizedCents = Math.round(data.optimized_monthly_cost * 100);
    const savingsCents = Math.round(data.monthly_savings * 100);
    const annualSavingsCents = Math.round(data.annual_savings * 100);

    if (optimizedCents > baselineCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["optimized_monthly_cost"],
        message: "Optimized monthly cost cannot exceed current monthly cost.",
      });
    }

    if (baselineCents - optimizedCents !== savingsCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["monthly_savings"],
        message:
          "Monthly savings must reconcile cleanly with current_monthly_cost - optimized_monthly_cost.",
      });
    }

    if (Math.abs(annualSavingsCents - savingsCents * 12) > 12) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["annual_savings"],
        message: "Annual savings deviates beyond allowed rounding bounds from 12x monthly savings.",
      });
    }
  });

export type OptimizationReport = z.infer<typeof optimizationReportSchema> & {
  idempotency_key: string | null;
  session_id_hash?: string | null;
  canonical_workload_fingerprint: string | null;
  pricing_snapshot_fingerprint: string | null;
  calculation_engine_version: string;
  is_published?: boolean;
  published_at?: string | null;
};

// Explicit allowlist schema for public workload data (no AI descriptions, credentials, or IPs)
const publicWorkloadSchema = z.object({
  provider: z.string(),
  model: z.string(),
  monthlyRequests: z.number().int().nonnegative(),
  averageInputTokens: z.number().int().nonnegative(),
  averageOutputTokens: z.number().int().nonnegative(),
  taskType: z.string(),
  qualityRequirement: z.string(),
  repeatedInputPrefix: z.number().int().min(0).max(100).optional(),
  batchEligibleRequests: z.number().int().min(0).max(100).optional(),
});

// Explicit allowlist schema for public optimization result (no internal metadata)
const publicOptimizationResultSchema = z.object({
  workloadCount: z.number().int().nonnegative(),
  totalMonthlyInputTokens: z.number().int().nonnegative(),
  totalMonthlyOutputTokens: z.number().int().nonnegative(),
  currentMonthlyCost: z.number().nonnegative(),
  currentAnnualCost: z.number().nonnegative(),
  optimizedMonthlyCostBeforeMeterline: z.number().nonnegative(),
  meterlineDiscountAmount: z.number().nonnegative(),
  optimizedMonthlyCost: z.number().nonnegative(),
  optimizedAnnualCost: z.number().nonnegative(),
  monthlySavingsBeforeMeterline: z.number().nonnegative(),
  monthlySavings: z.number().nonnegative(),
  annualSavings: z.number().nonnegative(),
  savingsPercentage: z.number().min(0).max(100),
  breakdown: z.object({
    modelSubstitution: z.number().nonnegative(),
    intelligentRouting: z.number().nonnegative().optional().default(0),
    promptCaching: z.number().nonnegative(),
    batchProcessing: z.number().nonnegative(),
    meterlineDiscount: z.number().nonnegative(),
  }),
  workloads: z.array(z.object({
    workloadIndex: z.number().int().nonnegative(),
    workload: publicWorkloadSchema,
    currentPricing: z.object({
      modelId: z.string(),
      displayName: z.string(),
      provider: z.string(),
      tier: z.string(),
      inputPricePerMillion: z.number().nonnegative(),
      outputPricePerMillion: z.number().nonnegative(),
      cachedInputPricePerMillion: z.number().nonnegative().optional(),
      contextWindow: z.number().int().nonnegative(),
      supportedTaskTypes: z.array(z.string()),
      sourceUrl: z.string().url(),
      verificationDate: z.string(),
      verificationStatus: z.string(),
    }),
    optimizedPricing: z.object({
      modelId: z.string(),
      displayName: z.string(),
      provider: z.string(),
      tier: z.string(),
      inputPricePerMillion: z.number().nonnegative(),
      outputPricePerMillion: z.number().nonnegative(),
      cachedInputPricePerMillion: z.number().nonnegative().optional(),
      contextWindow: z.number().int().nonnegative(),
      supportedTaskTypes: z.array(z.string()),
      sourceUrl: z.string().url(),
      verificationDate: z.string(),
      verificationStatus: z.string(),
    }),
    routing: z.object({
      applied: z.boolean(),
      routedSharePct: z.number().min(0).max(100),
      retainedSharePct: z.number().min(0).max(100),
      routedModelId: z.string().nullable(),
      retainedModelId: z.string(),
      reason: z.string(),
    }).optional(),
    monthlyInputTokens: z.number().int().nonnegative(),
    monthlyOutputTokens: z.number().int().nonnegative(),
    baselineMonthlyCost: z.number().nonnegative(),
    baselineAnnualCost: z.number().nonnegative(),
    optimizedMonthlyCostBeforeMeterline: z.number().nonnegative(),
    meterlineDiscountMonthly: z.number().nonnegative(),
    optimizedMonthlyCost: z.number().nonnegative(),
    optimizedAnnualCost: z.number().nonnegative(),
    monthlySavingsBeforeMeterline: z.number().nonnegative(),
    monthlySavings: z.number().nonnegative(),
    annualSavings: z.number().nonnegative(),
    savingsPercentage: z.number().min(0).max(100),
    breakdown: z.object({
      modelSubstitution: z.number().nonnegative(),
      intelligentRouting: z.number().nonnegative().optional().default(0),
      promptCaching: z.number().nonnegative(),
      batchProcessing: z.number().nonnegative(),
      meterlineDiscount: z.number().nonnegative(),
    }),
    recommendations: z.array(z.string()),
    skippedReasons: z.array(z.string()),
    alternativeModels: z.array(z.object({
      modelId: z.string(),
      displayName: z.string(),
      provider: z.string(),
      tier: z.string(),
      inputPricePerMillion: z.number().nonnegative(),
      outputPricePerMillion: z.number().nonnegative(),
      cachedInputPricePerMillion: z.number().nonnegative().optional(),
      contextWindow: z.number().int().nonnegative(),
      supportedTaskTypes: z.array(z.string()),
      estimatedMonthlyCost: z.number().nonnegative(),
      estimatedAnnualCost: z.number().nonnegative(),
      estimatedMonthlySavings: z.number().nonnegative(),
      estimatedSavingsPercentage: z.number().min(0).max(100),
      qualityTradeOff: z.string(),
      sourceUrl: z.string().url(),
      verificationDate: z.string(),
    })),
  })),
  alternativeModels: z.array(z.object({
    modelId: z.string(),
    displayName: z.string(),
    provider: z.string(),
    tier: z.string(),
    inputPricePerMillion: z.number().nonnegative(),
    outputPricePerMillion: z.number().nonnegative(),
    cachedInputPricePerMillion: z.number().nonnegative().optional(),
    contextWindow: z.number().int().nonnegative(),
    supportedTaskTypes: z.array(z.string()),
    estimatedMonthlyCost: z.number().nonnegative(),
    estimatedAnnualCost: z.number().nonnegative(),
    estimatedMonthlySavings: z.number().nonnegative(),
    estimatedSavingsPercentage: z.number().min(0).max(100),
    qualityTradeOff: z.string(),
    sourceUrl: z.string().url(),
    verificationDate: z.string(),
  })),
  pricingSources: z.array(z.object({
    provider: z.string(),
    modelId: z.string(),
    displayName: z.string(),
    sourceUrl: z.string().url(),
    verificationDate: z.string(),
    verificationStatus: z.string(),
  })),
  assumptions: z.array(z.string()),
  skippedReasons: z.array(z.string()),
});

export const publicOptimizationReportSchema = z.object({
  public_id: z.string().uuid(),
  workloads: z.array(publicWorkloadSchema),
  optimization_result: publicOptimizationResultSchema,
  pricing_snapshot_version: z.string().min(1).max(30),
  current_monthly_cost: z.number().nonnegative(),
  optimized_monthly_cost: z.number().nonnegative(),
  monthly_savings: z.number().nonnegative(),
  annual_savings: z.number().nonnegative(),
  savings_percentage: z.number().min(0).max(100),
  currency: z.string().length(3),
  created_at: z.string().optional(),
  published_at: z.string().nullable().optional(),
});

export type PublicOptimizationReport = z.infer<
  typeof publicOptimizationReportSchema
>;

export const leadSchema = z.object({
  id: z.string().uuid().optional(),
  reportId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(255),
  companyName: z.string().trim().max(255).nullable().optional(),
  role: z.string().trim().max(100).nullable().optional(),
  monthlySpendBand: z.enum(SPEND_BANDS).nullable().optional(),
  marketingConsent: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type Lead = z.infer<typeof leadSchema>;

export const priceAlertSubscriptionSchema = z.object({
  id: z.string().uuid().optional(),
  reportId: z.string().uuid().nullable().optional(),
  email: z.string().trim().toLowerCase().email().max(255),
  providerPreferences: z.array(z.string().trim().min(1)),
  modelPreferences: z.array(z.string().trim().min(1)),
  status: z.enum(SUBSCRIPTION_STATUSES),
  consentAt: z.string(),
  unsubscribeTokenHash: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, "unsubscribeTokenHash must be a 64-character SHA-256 hex digest"),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type PriceAlertSubscription = z.infer<
  typeof priceAlertSubscriptionSchema
>;

export const emailDeliverySchema = z.object({
  id: z.string().uuid().optional(),
  leadId: z.string().uuid().nullable().optional(),
  reportId: z.string().uuid().nullable().optional(),
  providerMessageId: z.string().trim().max(255).nullable().optional(),
  deliveryStatus: z.enum(EMAIL_DELIVERY_STATUSES),
  idempotencyKey: z.string().trim().min(1).max(255),
  attemptCount: z.number().int().nonnegative(),
  sanitizedErrorCode: z.string().trim().max(50).nullable().optional(),
  createdAt: z.string().optional(),
  sentAt: z.string().nullable().optional(),
});

export type EmailDelivery = z.infer<typeof emailDeliverySchema>;

export type OptimizationReportRow = {
  id: string;
  public_id: string;
  workloads: unknown[];
  optimization_result: Record<string, unknown>;
  pricing_snapshot_version: string;
  pricing_snapshot: Record<string, unknown>;
  current_monthly_cost: number | string;
  optimized_monthly_cost: number | string;
  monthly_savings: number | string;
  annual_savings: number | string;
  savings_percentage: number | string;
  currency: string;
  created_at: string;
  updated_at: string;
  idempotency_key: string | null;
  session_id_hash: string | null;
  canonical_workload_fingerprint: string | null;
  pricing_snapshot_fingerprint: string | null;
  calculation_engine_version: string;
  is_published: boolean;
  published_at: string | null;
};

export type LeadRow = {
  id: string;
  report_id: string;
  email: string;
  company_name: string | null;
  role: string | null;
  monthly_spend_band: SpendBand | null;
  marketing_consent: boolean;
  created_at: string;
  updated_at: string;
};

export type PriceAlertSubscriptionRow = {
  id: string;
  report_id: string | null;
  email: string;
  provider_preferences: string[];
  model_preferences: string[];
  status: SubscriptionStatus;
  consent_at: string;
  unsubscribe_token_hash: string;
  created_at: string;
  updated_at: string;
};

export type EmailDeliveryRow = {
  id: string;
  lead_id: string | null;
  report_id: string | null;
  provider_message_id: string | null;
  delivery_status: EmailDeliveryStatus;
  idempotency_key: string;
  attempt_count: number;
  sanitized_error_code: string | null;
  created_at: string;
  sent_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      optimization_reports: {
        Row: OptimizationReportRow;
        Insert: {
          id?: string;
          public_id: string;
          workloads: unknown[];
          optimization_result: Record<string, unknown>;
          pricing_snapshot_version: string;
          pricing_snapshot: Record<string, unknown>;
          current_monthly_cost: number;
          optimized_monthly_cost: number;
          monthly_savings: number;
          annual_savings: number;
          savings_percentage: number;
          currency: string;
          idempotency_key?: string | null;
          session_id_hash?: string | null;
          canonical_workload_fingerprint?: string | null;
          pricing_snapshot_fingerprint?: string | null;
          calculation_engine_version?: string;
          is_published?: boolean;
          published_at?: string | null;
        };
        Update: {
          is_published?: boolean;
          published_at?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: LeadRow;
        Insert: {
          id?: string;
          report_id: string;
          email: string;
          company_name?: string | null;
          role?: string | null;
          monthly_spend_band?: SpendBand | null;
          marketing_consent: boolean;
        };
        Update: {
          company_name?: string | null;
          role?: string | null;
          monthly_spend_band?: SpendBand | null;
          marketing_consent?: boolean;
        };
        Relationships: [];
      };
      price_alert_subscriptions: {
        Row: PriceAlertSubscriptionRow;
        Insert: {
          id?: string;
          report_id?: string | null;
          email: string;
          provider_preferences: string[];
          model_preferences: string[];
          status: SubscriptionStatus;
          consent_at?: string;
          unsubscribe_token_hash: string;
        };
        Update: {
          provider_preferences?: string[];
          model_preferences?: string[];
          status?: SubscriptionStatus;
          consent_at?: string;
        };
        Relationships: [];
      };
      email_deliveries: {
        Row: EmailDeliveryRow;
        Insert: {
          id?: string;
          lead_id?: string | null;
          report_id?: string | null;
          provider_message_id?: string | null;
          delivery_status: EmailDeliveryStatus;
          idempotency_key: string;
          attempt_count?: number;
          sanitized_error_code?: string | null;
          sent_at?: string | null;
        };
        Update: {
          provider_message_id?: string | null;
          delivery_status?: EmailDeliveryStatus;
          attempt_count?: number;
          sanitized_error_code?: string | null;
          sent_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export default Database;
