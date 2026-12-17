// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DuplicateRecordError } from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  isRedisAvailable: vi.fn(),
  getClientIP: vi.fn(),
  checkRateLimit: vi.fn(),
  readVerifiedSession: vi.fn(),
  isReportOwner: vi.fn(),
  checkSupabaseStatus: vi.fn(),
  getByPublicId: vi.fn(),
  createLead: vi.fn(),
  createDeliveryIdempotent: vi.fn(),
  updateDeliveryStatus: vi.fn(),
  sendReportEmail: vi.fn(),
}));

vi.mock("../../src/lib/security/redis", () => ({
  isRedisAvailable: mocks.isRedisAvailable,
}));
vi.mock("../../src/lib/security/client-ip", () => ({
  getClientIP: mocks.getClientIP,
}));
vi.mock("../../src/lib/security/rate-limit", () => ({
  checkRateLimit: mocks.checkRateLimit,
}));
vi.mock("../../src/lib/security/session", () => ({
  readVerifiedSession: mocks.readVerifiedSession,
  isReportOwner: mocks.isReportOwner,
}));
vi.mock("../../src/lib/supabase-client", () => ({
  checkSupabaseStatus: mocks.checkSupabaseStatus,
}));
vi.mock("../../src/lib/repositories/reports-repository", () => ({
  reportsRepository: {
    getByPublicId: mocks.getByPublicId,
  },
}));
vi.mock("../../src/lib/repositories/leads-repository", () => ({
  leadsRepository: {
    create: mocks.createLead,
  },
}));
vi.mock("../../src/lib/repositories/email-deliveries-repository", () => ({
  emailDeliveriesRepository: {
    createIdempotent: mocks.createDeliveryIdempotent,
    updateStatus: mocks.updateDeliveryStatus,
  },
}));
vi.mock("../../src/lib/email-service", () => ({
  sendReportEmail: mocks.sendReportEmail,
}));

import { POST } from "../../src/app/api/leads/route";

const REPORT_PUBLIC_ID = "22222222-2222-4222-8222-222222222222";
const OWNER_HASH = "a".repeat(64);

function makeRequest(body: unknown) {
  return new Request("http://localhost:3000/api/leads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/leads — Security, Ownership, Rate Limiting & Email Delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isRedisAvailable.mockResolvedValue(true);
    mocks.getClientIP.mockResolvedValue({ ipHash: "ip-hash" });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, remaining: 5, retryAfter: 0 });
    mocks.readVerifiedSession.mockResolvedValue({
      sessionId: "33333333-3333-4333-8333-333333333333",
      sessionIdHash: OWNER_HASH,
      isNew: false,
      signedToken: "signed",
    });
    mocks.isReportOwner.mockReturnValue(true);
    mocks.checkSupabaseStatus.mockResolvedValue({
      configured: true,
      apiReachable: true,
      schemaVerified: true,
    });
    mocks.getByPublicId.mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      public_id: REPORT_PUBLIC_ID,
      session_id_hash: OWNER_HASH,
      is_published: false,
      current_monthly_cost: 100,
      optimized_monthly_cost: 60,
      monthly_savings: 40,
      annual_savings: 480,
      savings_percentage: 40,
      optimization_result: {
        workloads: [{ recommendations: ["Switch to GPT-4o Mini"] }],
        assumptions: ["50% prompt cache hit rate"],
      },
    });
    mocks.createLead.mockResolvedValue({
      id: "44444444-4444-4444-8444-444444444444",
      reportId: "11111111-1111-4111-8111-111111111111",
      email: "user@example.com",
      companyName: null,
      role: null,
      monthlySpendBand: null,
      marketingConsent: false,
      createdAt: "2026-12-17T00:00:00.000Z",
    });
    mocks.createDeliveryIdempotent.mockResolvedValue({
      created: true,
      delivery: {
        id: "55555555-5555-4555-8555-555555555555",
        deliveryStatus: "pending",
      },
    });
    mocks.sendReportEmail.mockResolvedValue({
      deliveryId: "resend_msg_1",
      deliveryStatus: "sent",
      idempotencyKey: "key",
      attemptCount: 1,
    });
  });

  it("rejects invalid email and missing reportPublicId with 400", async () => {
    const res = await POST(
      makeRequest({ reportPublicId: "not-a-uuid", email: "invalid-email" })
    );
    expect(res.status).toBe(400);
  });

  it("fails closed with 503 when Redis rate limiting is unavailable", async () => {
    mocks.isRedisAvailable.mockResolvedValue(false);
    const res = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(res.status).toBe(503);
    expect(mocks.createLead).not.toHaveBeenCalled();
  });

  it("returns 429 Retry-After when IP, recipient, or report rate limit is exceeded", async () => {
    mocks.checkRateLimit.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      retryAfter: 45,
    });
    const res = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
  });

  it("blocks unauthorized submissions without session or non-owner session with 403", async () => {
    mocks.readVerifiedSession.mockResolvedValueOnce(null);
    const noSessionRes = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(noSessionRes.status).toBe(403);

    mocks.isReportOwner.mockReturnValueOnce(false);
    const nonOwnerRes = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(nonOwnerRes.status).toBe(403);
    expect(mocks.createLead).not.toHaveBeenCalled();
  });

  it("prevents duplicate leads with 409 Conflict", async () => {
    mocks.createLead.mockRejectedValueOnce(new DuplicateRecordError("Duplicate lead"));
    const res = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "USER@Example.COM " })
    );
    expect(res.status).toBe(409);
  });

  it("sends transactional email without leaking private link when unpublished, and preserves lead when email fails", async () => {
    const okRes = await POST(
      makeRequest({
        reportPublicId: REPORT_PUBLIC_ID,
        email: " USER@Example.com ",
        marketingConsent: false,
      })
    );
    expect(okRes.status).toBe(201);
    const okData = await okRes.json();
    expect(okData.emailStatus).toBe("sent");
    expect(okData.providerAccepted).toBe(true);
    expect(mocks.sendReportEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientEmail: "user@example.com",
        includePublicLink: false,
      })
    );
    expect(mocks.updateDeliveryStatus).toHaveBeenCalledWith(
      "55555555-5555-4555-8555-555555555555",
      "sent",
      "resend_msg_1"
    );

    // Concurrent retry where delivery already sent does not invoke Resend a second time
    mocks.sendReportEmail.mockClear();
    mocks.createDeliveryIdempotent.mockResolvedValueOnce({
      created: false,
      delivery: {
        id: "55555555-5555-4555-8555-555555555555",
        deliveryStatus: "sent",
      },
    });
    const retryRes = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(retryRes.status).toBe(201);
    const retryData = await retryRes.json();
    expect(retryData.emailStatus).toBe("already_sent");
    expect(mocks.sendReportEmail).not.toHaveBeenCalled();

    // Resend failure marks delivery failed while keeping persisted lead (201 + emailStatus=failed)
    mocks.sendReportEmail.mockRejectedValueOnce(new Error("Resend 502"));
    const failRes = await POST(
      makeRequest({ reportPublicId: REPORT_PUBLIC_ID, email: "user@example.com" })
    );
    expect(failRes.status).toBe(201);
    const failData = await failRes.json();
    expect(failData.emailStatus).toBe("failed");
    expect(failData.providerAccepted).toBe(false);
    expect(mocks.updateDeliveryStatus).toHaveBeenCalledWith(
      "55555555-5555-4555-8555-555555555555",
      "failed",
      undefined,
      "EMAIL_DELIVERY_FAILED"
    );
  });
});
