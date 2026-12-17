import { describe, expect, it, vi, beforeEach } from "vitest";
import { POST } from "../../src/app/api/reports/route";
import { generateReport } from "../../src/lib/reports/report-generation";
import { isRedisAvailable } from "../../src/lib/security/redis";
import { getClientIP } from "../../src/lib/security/client-ip";
import { checkRateLimit } from "../../src/lib/security/rate-limit";

vi.mock("server-only", () => ({}));
vi.mock("../../src/lib/reports/report-generation", () => ({
  generateReport: vi.fn(),
}));
vi.mock("../../src/lib/security/redis", () => ({
  isRedisAvailable: vi.fn(),
}));
vi.mock("../../src/lib/security/client-ip", () => ({
  getClientIP: vi.fn(),
}));
vi.mock("../../src/lib/security/rate-limit", () => ({
  checkRateLimit: vi.fn(),
}));

const sampleWorkload = {
  provider: "openai",
  model: "gpt-4o-mini",
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good-enough",
  repeatedInputPrefix: 10,
  batchEligibleRequests: 20,
};

function createMockRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/reports", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": JSON.stringify(body).length.toString(),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/reports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();

    (isRedisAvailable as vi.Mock).mockResolvedValue(true);
    (getClientIP as vi.Mock).mockResolvedValue({ ipHash: "test-ip-hash" });
    (checkRateLimit as vi.Mock).mockResolvedValue({
      allowed: true,
      remaining: 9,
      resetTime: Date.now() + 60000,
      retryAfter: 0,
    });
  });

  describe("Valid report generation", () => {
    it("should return 201 with report data for valid input", async () => {
      (generateReport as vi.Mock).mockResolvedValue({
        publicId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: new Date().toISOString(),
      });

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toHaveProperty("publicId");
      expect(data.currentMonthlyCost).toBe(10.50);
      expect(data.monthlySavings).toBe(3.30);
    });

    it("should accept and pass through idempotency key", async () => {
      (generateReport as vi.Mock).mockResolvedValue({
        publicId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: new Date().toISOString(),
      });

      const request = createMockRequest({
        workloads: [sampleWorkload],
        idempotencyKey: "test-idempotency-key-123"
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(generateReport).toHaveBeenCalledWith(
        expect.objectContaining({
          workloads: [sampleWorkload],
          idempotencyKey: "test-idempotency-key-123"
        })
      );
    });
  });

  describe("Content-Type validation", () => {
    it("should return 400 for missing Content-Type", async () => {
      const request = new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ workloads: [sampleWorkload] }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Content-Type must be application/json.");
    });

    it("should return 400 for non-JSON Content-Type", async () => {
      const request = new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ workloads: [sampleWorkload] }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Content-Type must be application/json.");
    });
  });

  describe("Request size limits", () => {
    it("should return 413 for request body > 100KB", async () => {
      const largeBody = { workloads: Array.from({ length: 1000 }, () => sampleWorkload) };
      const request = new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "content-length": "200000",
        },
        body: JSON.stringify(largeBody),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(413);
      expect(data.error).toContain("Request body too large");
    });
  });

  describe("Invalid JSON handling", () => {
    it("should return 400 for invalid JSON", async () => {
      const request = new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "invalid json",
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Invalid JSON in request body.");
    });
  });

  describe("Schema validation", () => {
    it("should return 400 for missing workloads", async () => {
      const request = createMockRequest({ workloads: [] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("At least one workload is required");
    });

    it("should return 400 for >20 workloads", async () => {
      const workloads = Array.from({ length: 21 }, () => sampleWorkload);
      const request = createMockRequest({ workloads });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe("Maximum 20 workloads allowed");
    });

    it("should return 400 for invalid workload structure", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error("Workload #1: Model name is required")
      );

      const request = createMockRequest({ workloads: [{}] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe("validation_error");
    });

    it("should return 400 for invalid idempotency key (empty)", async () => {
      const request = createMockRequest({
        workloads: [sampleWorkload],
        idempotencyKey: ""
      });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      // Zod returns a specific error message for strings that are too small
      expect(data.error).toContain("Too small");
    });
  });

  describe("Unsupported model rejection", () => {
    it("should return 400 for unsupported model", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error('Verified pricing not available for model "invalid-model" (openai)')
      );

      const request = createMockRequest({ workloads: [{ ...sampleWorkload, model: "invalid-model" }] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe("unsupported_model");
    });

    it("should return 400 for provider/model mismatch", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error('Model "gpt-4o" does not belong to provider "anthropic"')
      );

      const request = createMockRequest({ workloads: [{ ...sampleWorkload, provider: "anthropic", model: "gpt-4o" }] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe("provider_model_mismatch");
    });
  });

  describe("Financial validation", () => {
    it("should return 400 for financial reconciliation failure", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error("Monthly savings must reconcile with current - optimized cost")
      );

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.code).toBe("financial_validation_error");
    });
  });

  describe("Rate limiting", () => {
    it("should return 429 when rate limited", async () => {
      (checkRateLimit as vi.Mock).mockResolvedValue({
        allowed: false,
        remaining: 0,
        resetTime: Date.now() + 60000,
        retryAfter: 60,
      });

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.code).toBe("rate_limited");
      expect(response.headers.get("Retry-After")).toBe("60");
    });

    it("should return 503 when Redis unavailable during rate limiting", async () => {
      (checkRateLimit as vi.Mock).mockResolvedValue({
        allowed: false,
        remaining: 0,
        resetTime: Date.now() + 60000,
        retryAfter: 60,
        unavailable: true,
      });

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.code).toBe("redis_unavailable");
      expect(data.retryable).toBe(true);
    });
  });

  describe("Redis failure behavior", () => {
    it("should return 503 when Redis unavailable", async () => {
      (isRedisAvailable as vi.Mock).mockResolvedValue(false);

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.error).toContain("temporarily unavailable");
      expect(data.retryable).toBe(true);
    });
  });

  describe("Supabase failure handling", () => {
    it("should return 503 for database connection failure", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error("connection failure")
      );

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(503);
      expect(data.code).toBe("database_unavailable");
      expect(data.retryable).toBe(true);
    });

    it("should return 409 for duplicate report", async () => {
      (generateReport as vi.Mock).mockRejectedValue(
        new Error("23505")
      );

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(409);
      expect(data.code).toBe("duplicate_report");
    });
  });

  describe("Idempotency", () => {
    it("should return same report for identical idempotency key (browser refresh retry)", async () => {
      const existingReport = {
        publicId: "existing-report-id",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: "2024-01-01T00:00:00.000Z",
      };

      (generateReport as vi.Mock).mockResolvedValue(existingReport);

      // First request (simulating initial save)
      const request1 = createMockRequest({
        workloads: [sampleWorkload],
        idempotencyKey: "same-idempotency-key-for-refresh"
      });
      const response1 = await POST(request1);
      const data1 = await response1.json();

      // Second request (simulating browser refresh and retry)
      const request2 = createMockRequest({
        workloads: [sampleWorkload],
        idempotencyKey: "same-idempotency-key-for-refresh"
      });
      const response2 = await POST(request2);
      const data2 = await response2.json();

      expect(response1.status).toBe(201);
      expect(response2.status).toBe(201);
      expect(data1.publicId).toBe(data2.publicId);
      expect(data1.publicId).toBe("existing-report-id");
      expect(data1.createdAt).toBe(data2.createdAt);
    });

    it("should create new report for different workload with same idempotency key structure", async () => {
      const report1 = {
        publicId: "report-1",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: "2024-01-01T00:00:00.000Z",
      };

      const report2 = {
        ...report1,
        publicId: "report-2",
        currentMonthlyCost: 15.00,
      };

      (generateReport as vi.Mock)
        .mockResolvedValueOnce(report1)
        .mockResolvedValueOnce(report2);

      // Different workloads should generate different reports
      const request1 = createMockRequest({
        workloads: [sampleWorkload],
        idempotencyKey: "key-1"
      });
      const response1 = await POST(request1);
      const data1 = await response1.json();

      const request2 = createMockRequest({
        workloads: [{ ...sampleWorkload, model: "gpt-4o" }],
        idempotencyKey: "key-2"
      });
      const response2 = await POST(request2);
      const data2 = await response2.json();

      expect(data1.publicId).toBe("report-1");
      expect(data2.publicId).toBe("report-2");
      expect(data1.publicId).not.toBe(data2.publicId);
    });

    it("should handle concurrent identical requests returning same report", async () => {
      const existingReport = {
        publicId: "concurrent-report-id",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: "2024-01-01T00:00:00.000Z",
      };

      (generateReport as vi.Mock).mockResolvedValue(existingReport);

      const requests = Array.from({ length: 3 }, () =>
        createMockRequest({
          workloads: [sampleWorkload],
          idempotencyKey: "concurrent-idempotency-key"
        })
      );
      const responses = await Promise.all(requests.map(r => POST(r)));

      expect(responses.every(r => r.status === 201)).toBe(true);
      const bodies = await Promise.all(responses.map(r => r.json()));
      const publicIds = bodies.map(b => b.publicId);

      // All concurrent requests with same idempotency key should return same report
      expect(new Set(publicIds).size).toBe(1);
      expect(publicIds[0]).toBe("concurrent-report-id");
    });

    it("should allow intentional new reports (no idempotency key = new report each time)", async () => {
      const report1 = {
        publicId: "report-1",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: "2024-01-01T00:00:00.000Z",
      };

      const report2 = {
        ...report1,
        publicId: "report-2",
      };

      (generateReport as vi.Mock)
        .mockResolvedValueOnce(report1)
        .mockResolvedValueOnce(report2);

      // No idempotency key = intentional new report
      const request1 = createMockRequest({ workloads: [sampleWorkload] });
      const response1 = await POST(request1);
      const data1 = await response1.json();

      const request2 = createMockRequest({ workloads: [sampleWorkload] });
      const response2 = await POST(request2);
      const data2 = await response2.json();

      expect(data1.publicId).toBe("report-1");
      expect(data2.publicId).toBe("report-2");
      expect(data1.publicId).not.toBe(data2.publicId);
    });
  });

  describe("Response field allowlisting", () => {
    it("should only return necessary fields", async () => {
      (generateReport as vi.Mock).mockResolvedValue({
        publicId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
        currentMonthlyCost: 10.50,
        optimizedMonthlyCost: 7.20,
        monthlySavings: 3.30,
        annualSavings: 39.60,
        savingsPercentage: 31.43,
        currency: "USD",
        createdAt: new Date().toISOString(),
      });

      const request = createMockRequest({ workloads: [sampleWorkload] });
      const response = await POST(request);
      const data = await response.json();

      expect(data).toHaveProperty("publicId");
      expect(data).toHaveProperty("currentMonthlyCost");
      expect(data).toHaveProperty("optimizedMonthlyCost");
      expect(data).toHaveProperty("monthlySavings");
      expect(data).toHaveProperty("annualSavings");
      expect(data).toHaveProperty("savingsPercentage");
      expect(data).toHaveProperty("currency");
      expect(data).toHaveProperty("createdAt");
      // Should not have internal fields
      expect(data).not.toHaveProperty("id");
      expect(data).not.toHaveProperty("updated_at");
      expect(data).not.toHaveProperty("pricing_snapshot");
    });
  });
});