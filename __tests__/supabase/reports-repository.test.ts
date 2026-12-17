import { beforeEach, describe, expect, it, vi } from "vitest";
import { supabase } from "../../src/lib/supabase-client";
import {
  reportsRepository,
  type ReportsRepository,
} from "../../src/lib/repositories/reports-repository";
import {
  DatabaseOperationError,
  ImmutableRecordError,
  type OptimizationReportRow,
} from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const { mockFrom } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: {
    from: mockFrom,
  },
}));

describe("Phase 4.1: Reports Repository", () => {
  const samplePublicId = "11111111-1111-4111-8111-111111111111";
  const sampleRow: OptimizationReportRow = {
    id: "22222222-2222-4222-8222-222222222222",
    public_id: samplePublicId,
    workloads: [{ provider: "openai", model: "gpt-4o" }],
    optimization_result: { monthlySavings: 40 },
    pricing_snapshot_version: "2026-06-15",
    pricing_snapshot: { models: 20 },
    current_monthly_cost: 100,
    optimized_monthly_cost: 60,
    monthly_savings: 40,
    annual_savings: 480,
    savings_percentage: 40,
    currency: "USD",
    created_at: "2026-12-17T00:00:00.000Z",
    updated_at: "2026-12-17T00:00:00.000Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockFrom.mockReset();
  });

  it("exposes typed ReportsRepository methods including allowlisted public lookup", () => {
    const repo: ReportsRepository = reportsRepository;
    expect(typeof repo.getByPublicId).toBe("function");
    expect(typeof repo.getPublicReportByPublicId).toBe("function");
    expect(typeof repo.list).toBe("function");
    expect(typeof repo.create).toBe("function");
    expect(typeof repo.update).toBe("function");
    expect(typeof repo.delete).toBe("function");
    expect(typeof repo.getWithLeadCount).toBe("function");
  });

  it("separates public allowlisted fields from internal id, pricing_snapshot, and updated_at", async () => {
    let selectedColumns = "";
    mockFrom.mockReturnValueOnce({
      select: (cols: string) => {
        selectedColumns = cols;
        const queryResult = {
          maybeSingle: async () => ({
            data: {
              id: sampleRow.id, // even if returned by a buggy mock, parser must strip it
              public_id: sampleRow.public_id,
              workloads: [
                {
                  provider: "openai",
                  model: "gpt-4o",
                  monthlyRequests: 10000,
                  averageInputTokens: 1000,
                  averageOutputTokens: 500,
                  taskType: "chat",
                  qualityRequirement: "good-enough",
                  repeatedInputPrefix: 0,
                  batchEligibleRequests: 0,
                },
              ],
              optimization_result: {
                workloadCount: 1,
                totalMonthlyInputTokens: 10000000,
                totalMonthlyOutputTokens: 5000000,
                currentMonthlyCost: 100,
                currentAnnualCost: 1200,
                optimizedMonthlyCostBeforeMeterline: 80,
                meterlineDiscountAmount: 16,
                optimizedMonthlyCost: 64,
                optimizedAnnualCost: 768,
                monthlySavingsBeforeMeterline: 20,
                monthlySavings: 36,
                annualSavings: 432,
                savingsPercentage: 36,
                breakdown: {
                  modelSubstitution: 15,
                  intelligentRouting: 0,
                  promptCaching: 5,
                  batchProcessing: 0,
                  meterlineDiscount: 16,
                },
                workloads: [],
                alternativeModels: [],
                pricingSources: [],
                assumptions: [],
                skippedReasons: [],
              },
              pricing_snapshot_version: sampleRow.pricing_snapshot_version,
              current_monthly_cost: sampleRow.current_monthly_cost,
              optimized_monthly_cost: sampleRow.optimized_monthly_cost,
              monthly_savings: sampleRow.monthly_savings,
              annual_savings: sampleRow.annual_savings,
              savings_percentage: sampleRow.savings_percentage,
              currency: sampleRow.currency,
              created_at: sampleRow.created_at,
              email: "private@example.com",
              unsubscribe_token_hash: "deadbeef",
            },
            error: null,
          }),
        };
        return {
          eq: () => ({
            eq: () => queryResult,
            maybeSingle: queryResult.maybeSingle,
          }),
        };
      },
    });

    const publicReport = await reportsRepository.getPublicReportByPublicId(
      samplePublicId
    );

    expect(supabase.from).toHaveBeenCalledWith("optimization_reports");
    expect(selectedColumns).not.toContain("*");
    expect(selectedColumns).not.toContain("updated_at");
    expect(publicReport).not.toBeNull();
    expect(publicReport).not.toHaveProperty("id");
    expect(publicReport).not.toHaveProperty("updated_at");
    expect(publicReport).not.toHaveProperty("email");
    expect(publicReport).not.toHaveProperty("unsubscribe_token_hash");
    expect(publicReport?.public_id).toBe(samplePublicId);
    expect(publicReport?.monthly_savings).toBe(40);
  });

  it("lists reports ordered by created_at descending with optional limit", async () => {
    const orderSpy = vi.fn().mockReturnValue({
      limit: async () => ({ data: [sampleRow], error: null }),
    });
    mockFrom.mockReturnValueOnce({
      select: () => ({
        order: orderSpy,
      }),
    });

    const results = await reportsRepository.list({ limit: 5 });
    expect(mockFrom).toHaveBeenCalledWith("optimization_reports");
    expect(orderSpy).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(results).toHaveLength(1);
    expect(results[0].public_id).toBe(samplePublicId);
  });

  it("rejects non-reconciled financial totals before inserting and blocks silent snapshot overwrites", async () => {
    await expect(
      reportsRepository.create({
        public_id: samplePublicId,
        workloads: [],
        optimization_result: {},
        pricing_snapshot_version: "2026-06-15",
        pricing_snapshot: {},
        current_monthly_cost: 100,
        optimized_monthly_cost: 60,
        monthly_savings: 35, // inconsistent with 100 - 60 = 40
        annual_savings: 420,
        savings_percentage: 40,
        currency: "USD",
      })
    ).rejects.toThrow();

    expect(mockFrom).not.toHaveBeenCalled();

    await expect(
      reportsRepository.update(sampleRow.id, { monthly_savings: 999 })
    ).rejects.toThrow(ImmutableRecordError);
  });

  it("throws DatabaseOperationError instead of swallowing database failures", async () => {
    mockFrom.mockReturnValueOnce({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: null,
            error: { code: "08006", message: "connection failure" },
          }),
        }),
      }),
    });

    await expect(
      reportsRepository.getByPublicId(samplePublicId)
    ).rejects.toThrow(DatabaseOperationError);
  });
});
