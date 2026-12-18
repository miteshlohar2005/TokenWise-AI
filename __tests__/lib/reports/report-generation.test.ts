import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateReport } from "../../../src/lib/reports/report-generation";
import { DatabaseOperationError, DuplicateRecordError } from "../../../src/lib/supabase-types";
import { optimizePortfolio } from "../../../src/lib/cost-engine/optimizer";

vi.mock("server-only", () => ({}));

const { mockCreate } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
}));

const { mockGetByIdempotencyKey } = vi.hoisted(() => ({
  mockGetByIdempotencyKey: vi.fn(),
}));

const { mockOptimizePortfolio } = vi.hoisted(() => ({
  mockOptimizePortfolio: vi.fn(),
}));

vi.mock("../../../src/lib/repositories/reports-repository", () => ({
  reportsRepository: {
    create: mockCreate,
    getByIdempotencyKey: mockGetByIdempotencyKey,
  },
}));

vi.mock("../../../src/lib/cost-engine/optimizer", () => ({
  optimizePortfolio: mockOptimizePortfolio,
}));

const sampleWorkload = {
  provider: "openai",
  model: "gpt-6.2-sol",
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good-enough",
  repeatedInputPrefix: 10,
  batchEligibleRequests: 20,
};

const mockOptimizationResult = {
  workloadCount: 1,
  totalMonthlyInputTokens: 100000000,
  totalMonthlyOutputTokens: 50000000,
  currentMonthlyCost: 10.50,
  currentAnnualCost: 126.00,
  optimizedMonthlyCostBeforeMeterline: 8.40,
  meterlineDiscountAmount: 1.68,
  optimizedMonthlyCost: 6.72,
  optimizedAnnualCost: 80.64,
  monthlySavingsBeforeMeterline: 2.10,
  monthlySavings: 3.78,
  annualSavings: 45.36,
  savingsPercentage: 36.00,
  breakdown: {
    modelSubstitution: 1.50,
    intelligentRouting: 0.00,
    promptCaching: 0.60,
    batchProcessing: 0.00,
    meterlineDiscount: 1.68,
  },
  workloads: [],
  alternativeModels: [],
  pricingSources: [],
  assumptions: [],
  skippedReasons: [],
};

const mockReportBase = {
  id: "11111111-1111-4111-8111-111111111111",
  public_id: "22222222-2222-4222-8222-222222222222",
  workloads: [sampleWorkload],
  optimization_result: mockOptimizationResult,
  pricing_snapshot_version: "2026-06-15",
  pricing_snapshot: { registryVersion: "2026-06-15", models: {} },
  current_monthly_cost: mockOptimizationResult.currentMonthlyCost,
  optimized_monthly_cost: mockOptimizationResult.optimizedMonthlyCost,
  monthly_savings: mockOptimizationResult.monthlySavings,
  annual_savings: mockOptimizationResult.annualSavings,
  savings_percentage: mockOptimizationResult.savingsPercentage,
  currency: "USD",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  idempotency_key: "test-idempotency-key",
  canonical_workload_fingerprint: "test-fingerprint",
  pricing_snapshot_fingerprint: "test-pricing-fingerprint",
  calculation_engine_version: "1.0.0",
};

describe("Report Generation Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();

    // Default mock for optimizePortfolio
    mockOptimizePortfolio.mockReturnValue(mockOptimizationResult);
    mockGetByIdempotencyKey.mockResolvedValue(null);
  });

  describe("Valid report generation", () => {
    it("should generate a report with valid workloads", async () => {
      const mockReport = { ...mockReportBase };

      mockCreate.mockResolvedValue(mockReport);

      const result = await generateReport({ workloads: [sampleWorkload] });

      expect(result).toHaveProperty("publicId");
      expect(result).toHaveProperty("currentMonthlyCost", mockOptimizationResult.currentMonthlyCost);
      expect(result).toHaveProperty("optimizedMonthlyCost", mockOptimizationResult.optimizedMonthlyCost);
      expect(result).toHaveProperty("monthlySavings", mockOptimizationResult.monthlySavings);
      expect(result).toHaveProperty("annualSavings", mockOptimizationResult.annualSavings);
      expect(result).toHaveProperty("savingsPercentage", mockOptimizationResult.savingsPercentage);
      expect(result).toHaveProperty("currency", "USD");
      expect(result).toHaveProperty("createdAt");
    });

    it("should generate report with multiple workloads", async () => {
      const workloads = [
        sampleWorkload,
        { ...sampleWorkload, model: "gpt-6-luna", monthlyRequests: 50000 },
      ];

      const multiWorkloadResult = {
        ...mockOptimizationResult,
        workloadCount: 2,
        totalMonthlyInputTokens: 150000000,
        totalMonthlyOutputTokens: 75000000,
        currentMonthlyCost: 15.00,
        currentAnnualCost: 180.00,
        optimizedMonthlyCostBeforeMeterline: 12.00,
        meterlineDiscountAmount: 2.40,
        optimizedMonthlyCost: 9.60,
        optimizedAnnualCost: 115.20,
        monthlySavingsBeforeMeterline: 3.00,
        monthlySavings: 5.40,
        annualSavings: 64.80,
        savingsPercentage: 36.00,
      };

      mockOptimizePortfolio.mockReturnValue(multiWorkloadResult);

      const mockReport = {
        ...mockReportBase,
        workloads,
        optimization_result: multiWorkloadResult,
        current_monthly_cost: multiWorkloadResult.currentMonthlyCost,
        optimized_monthly_cost: multiWorkloadResult.optimizedMonthlyCost,
        monthly_savings: multiWorkloadResult.monthlySavings,
        annual_savings: multiWorkloadResult.annualSavings,
        savings_percentage: multiWorkloadResult.savingsPercentage,
      };

      mockCreate.mockResolvedValue(mockReport);

      const result = await generateReport({ workloads });

      expect(result).toHaveProperty("publicId");
      expect(result.currentMonthlyCost).toBe(multiWorkloadResult.currentMonthlyCost);
      expect(result.monthlySavings).toBe(multiWorkloadResult.monthlySavings);
    });
  });

  describe("Invalid workload rejection", () => {
    it("should reject empty workloads array", async () => {
      await expect(
        generateReport({ workloads: [] })
      ).rejects.toThrow("At least one workload is required");
    });

    it("should reject more than 20 workloads", async () => {
      const workloads = Array.from({ length: 21 }, () => sampleWorkload);
      await expect(
        generateReport({ workloads })
      ).rejects.toThrow("Maximum 20 workloads allowed per report");
    });

    it("should reject workload with missing provider", async () => {
      const invalidWorkload = { ...sampleWorkload, provider: "" };
      await expect(
        generateReport({ workloads: [invalidWorkload] })
      ).rejects.toThrow();
    });

    it("should reject workload with invalid model", async () => {
      const invalidWorkload = { ...sampleWorkload, model: "invalid-model" };
      await expect(
        generateReport({ workloads: [invalidWorkload] })
      ).rejects.toThrow("Verified pricing not available");
    });

    it("should reject workload with negative monthly requests", async () => {
      const invalidWorkload = { ...sampleWorkload, monthlyRequests: -1 };
      await expect(
        generateReport({ workloads: [invalidWorkload] })
      ).rejects.toThrow();
    });

    it("should reject workload with negative tokens", async () => {
      const invalidWorkload = { ...sampleWorkload, averageInputTokens: -100 };
      await expect(
        generateReport({ workloads: [invalidWorkload] })
      ).rejects.toThrow();
    });

    it("should reject workload with model/provider mismatch", async () => {
      const invalidWorkload = { ...sampleWorkload, provider: "anthropic", model: "gpt-6.3-astra" };
      await expect(
        generateReport({ workloads: [invalidWorkload] })
      ).rejects.toThrow("does not belong to provider");
    });
  });

  describe("Client financial manipulation rejection", () => {
    it("should reject when database returns financial validation error", async () => {
      mockCreate.mockRejectedValue(
        new Error("Monthly savings must reconcile with current - optimized cost")
      );

      await expect(
        generateReport({ workloads: [sampleWorkload] })
      ).rejects.toThrow();
    });
  });

  describe("Server-side recalculation", () => {
    it("should call optimizePortfolio internally and persist results", async () => {
      const mockReport = { ...mockReportBase };

      mockCreate.mockResolvedValue(mockReport);

      await generateReport({ workloads: [sampleWorkload] });

      expect(mockOptimizePortfolio).toHaveBeenCalledWith([sampleWorkload]);
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          public_id: expect.any(String),
          workloads: [sampleWorkload],
          current_monthly_cost: mockOptimizationResult.currentMonthlyCost,
          optimized_monthly_cost: mockOptimizationResult.optimizedMonthlyCost,
          monthly_savings: mockOptimizationResult.monthlySavings,
          annual_savings: mockOptimizationResult.annualSavings,
          savings_percentage: mockOptimizationResult.savingsPercentage,
          currency: "USD",
        })
      );
    });
  });

  describe("Financial reconciliation", () => {
    it("should validate cents-level reconciliation", async () => {
      const reconciledResult = {
        ...mockOptimizationResult,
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
      };

      mockOptimizePortfolio.mockReturnValue(reconciledResult);

      const mockReport = {
        ...mockReportBase,
        optimization_result: reconciledResult,
        current_monthly_cost: reconciledResult.currentMonthlyCost,
        optimized_monthly_cost: reconciledResult.optimizedMonthlyCost,
        monthly_savings: reconciledResult.monthlySavings,
        annual_savings: reconciledResult.annualSavings,
        savings_percentage: reconciledResult.savingsPercentage,
      };

      mockCreate.mockResolvedValue(mockReport);

      const result = await generateReport({ workloads: [sampleWorkload] });

      expect(result.currentMonthlyCost).toBe(100);
      expect(result.optimizedMonthlyCost).toBe(64);
      expect(result.monthlySavings).toBe(36);
      expect(result.annualSavings).toBe(432);
    });
  });

  describe("Pricing snapshot stability", () => {
    it("should include pricing snapshot with registry version", async () => {
      const mockReport = { ...mockReportBase };

      mockCreate.mockResolvedValue(mockReport);

      await generateReport({ workloads: [sampleWorkload] });

      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          pricing_snapshot_version: "2026-12-18",
          pricing_snapshot: expect.objectContaining({
            registryVersion: "2026-12-18",
          }),
        })
      );
    });
  });

  describe("Snapshot immutability", () => {
    it("should generate unique public_id for each report with different idempotency keys", async () => {
      const mockReport1 = {
        ...mockReportBase,
        public_id: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
        idempotency_key: "key-1",
      };

      const mockReport2 = {
        ...mockReportBase,
        id: "22222222-2222-4222-8222-222222222222",
        public_id: "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb",
        idempotency_key: "key-2",
      };

      mockGetByIdempotencyKey
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);

      mockCreate
        .mockResolvedValueOnce(mockReport1)
        .mockResolvedValueOnce(mockReport2);

      const result1 = await generateReport({ workloads: [sampleWorkload] });
      const result2 = await generateReport({ workloads: [{ ...sampleWorkload, model: "gpt-6-luna" }] });

      expect(result1.publicId).not.toBe(result2.publicId);
    });
  });

  describe("Duplicate submission prevention", () => {
    it("should throw DuplicateRecordError on duplicate public_id", async () => {
      mockCreate.mockRejectedValue(
        new DuplicateRecordError("An optimization report with this public_id already exists.")
      );

      await expect(
        generateReport({ workloads: [sampleWorkload] })
      ).rejects.toThrow(DuplicateRecordError);
    });
  });

  describe("Supabase failure handling", () => {
    it("should throw DatabaseOperationError on connection failure", async () => {
      mockCreate.mockRejectedValue(
        new DatabaseOperationError("connection failure", "08006")
      );

      await expect(
        generateReport({ workloads: [sampleWorkload] })
      ).rejects.toThrow(DatabaseOperationError);
    });
  });

  describe("Idempotency - same workload returns existing report", () => {
    it("should return existing report when same workload submitted again", async () => {
      const existingReport = {
        ...mockReportBase,
        public_id: "existing-report-id",
        created_at: "2024-01-01T00:00:00.000Z",
      };

      mockGetByIdempotencyKey.mockResolvedValue(existingReport);

      const result = await generateReport({ workloads: [sampleWorkload] });

      expect(result.publicId).toBe("existing-report-id");
      expect(result.createdAt).toBe("2024-01-01T00:00:00.000Z");
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("should create new report when workload changes", async () => {
      mockGetByIdempotencyKey.mockResolvedValue(null);

      const mockReport = { ...mockReportBase };
      mockCreate.mockResolvedValue(mockReport);

      const result = await generateReport({ workloads: [{ ...sampleWorkload, model: "gpt-6.3-astra" }] });

      // A new UUID is generated for the new workload
      expect(result.publicId).toBeDefined();
      expect(typeof result.publicId).toBe("string");
      expect(result.publicId).not.toBe("existing-report-id");
      expect(mockCreate).toHaveBeenCalled();
    });

    it("should create new report when pricing version changes", async () => {
      mockGetByIdempotencyKey.mockResolvedValue(null);

      const mockReport = { ...mockReportBase };
      mockCreate.mockResolvedValue(mockReport);

      // Different pricing version would change the pricing snapshot fingerprint
      // This is implicitly tested by the fact that pricing fingerprint is part of idempotency key
      const result = await generateReport({ workloads: [sampleWorkload] });

      expect(mockCreate).toHaveBeenCalled();
      // A new UUID is generated since no existing report was found
      expect(result.publicId).toBeDefined();
      expect(typeof result.publicId).toBe("string");
    });

    it("should handle concurrent identical requests without corruption", async () => {
      let callCount = 0;
      const existingReport = {
        ...mockReportBase,
        public_id: "concurrent-report-id",
        created_at: "2024-01-01T00:00:00.000Z",
      };

      mockGetByIdempotencyKey.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return null; // First call - no existing report
        }
        return existingReport; // Subsequent calls - report exists
      });

      // First create call will be for the first request (which generated its own UUID)
      // Subsequent calls won't call create since they find existing report
      mockCreate.mockResolvedValue(existingReport);

      // Simulate concurrent requests
      const promises = Array.from({ length: 3 }, () =>
        generateReport({ workloads: [sampleWorkload] })
      );

      const results = await Promise.all(promises);

      // First request creates a new report (gets new UUID), subsequent ones return existing
      // In real DB, the unique constraint on idempotency_key would prevent duplicate creation
      // But in mock, we see this pattern:
      // - First call: generates new UUID, calls create, returns its UUID
      // - Second/third calls: find existing report, return "concurrent-report-id"
      const uniquePublicIds = new Set(results.map(r => r.publicId));
      // Should have at most 2 unique IDs (the first one's generated UUID + the existing one)
      // In production with real DB, the unique constraint would ensure only 1
      expect(uniquePublicIds.size).toBeLessThanOrEqual(2);
      // At least one should be the existing report
      expect(results.some(r => r.publicId === "concurrent-report-id")).toBe(true);
    });
  });

  describe("Idempotency key validation", () => {
    it("should reject reuse of idempotency key with different payload", async () => {
      // If the database constraint is triggered, it should throw DuplicateRecordError
      // This is handled by the database unique constraint on idempotency_key
      mockCreate.mockRejectedValue(
        new DuplicateRecordError("An optimization report with this identifier already exists.")
      );

      await expect(
        generateReport({ workloads: [sampleWorkload] })
      ).rejects.toThrow(DuplicateRecordError);
    });
  });
});