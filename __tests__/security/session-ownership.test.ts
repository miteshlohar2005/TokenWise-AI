// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildSessionSetCookieHeader,
  getOrCreateSession,
  isReportOwner,
  readVerifiedSession,
  SESSION_COOKIE_NAME,
  verifySignedSessionToken,
} from "../../src/lib/security/session";
import {
  generateSHA256Fingerprint,
  serializeCanonical,
} from "../../src/lib/security/canonical-serializer";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

describe("Session-Scoped Ownership & Canonical Fingerprints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SESSION_SECRET = "test-session-signing-secret-123456";
  });

  it("issues cryptographically signed HttpOnly anonymous sessions and verifies signatures", async () => {
    const req = new Request("http://localhost:3000/api/reports", { method: "POST" });
    const session = await getOrCreateSession(req);

    expect(session.isNew).toBe(true);
    expect(session.sessionIdHash).toMatch(/^[0-9a-f]{64}$/);
    expect(verifySignedSessionToken(session.signedToken)).toBe(session.sessionId);

    const cookieHeader = buildSessionSetCookieHeader(session.signedToken);
    expect(cookieHeader).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(cookieHeader).toContain("HttpOnly");
    expect(cookieHeader).toContain("SameSite=Lax");
    expect(cookieHeader).toContain("Path=/");

    // Tampered token must be rejected
    const tampered = `${session.sessionId}.${"a".repeat(64)}`;
    expect(verifySignedSessionToken(tampered)).toBeNull();
  });

  it("reuses existing verified session across requests and isolates different sessions", async () => {
    const first = await getOrCreateSession(new Request("http://localhost:3000/api/reports"));
    const cookieVal = `${SESSION_COOKIE_NAME}=${encodeURIComponent(first.signedToken)}`;

    const returning = await readVerifiedSession(
      new Request("http://localhost:3000/api/leads", {
        headers: { cookie: cookieVal },
      })
    );
    expect(returning).not.toBeNull();
    expect(returning?.sessionIdHash).toBe(first.sessionIdHash);

    const returningContext = await getOrCreateSession(
      new Request("http://localhost:3000/api/reports", {
        headers: { cookie: cookieVal },
      })
    );
    expect(returningContext.sessionIdHash).toBe(first.sessionIdHash);
    expect(returningContext.isNew).toBe(false);

    const other = await getOrCreateSession(new Request("http://localhost:3000/api/reports"));
    expect(other.sessionIdHash).not.toBe(first.sessionIdHash);
    expect(isReportOwner(first.sessionIdHash, first.sessionIdHash)).toBe(true);
    expect(isReportOwner(first.sessionIdHash, other.sessionIdHash)).toBe(false);
    expect(isReportOwner(null, first.sessionIdHash)).toBe(false);
    expect(isReportOwner(first.sessionIdHash, null)).toBe(false);
  });

  it("produces deterministic SHA-256 canonical fingerprints regardless of nested object key order", () => {
    const payloadA = {
      workloads: [
        {
          provider: "openai",
          model: "gpt-4o",
          meta: { nested: { b: 2, a: 1 }, list: [10, 20] },
        },
      ],
      version: "1.0.0",
    };

    const payloadB = {
      version: "1.0.0",
      workloads: [
        {
          meta: { list: [10, 20], nested: { a: 1, b: 2 } },
          model: "gpt-4o",
          provider: "openai",
        },
      ],
    };

    expect(serializeCanonical(payloadA)).toBe(serializeCanonical(payloadB));
    expect(generateSHA256Fingerprint(payloadA)).toBe(generateSHA256Fingerprint(payloadB));
    expect(generateSHA256Fingerprint(payloadA)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("binds POST /api/reports to sessionIdHash, returning 200 on retry and 409 on payload conflict", async () => {
    vi.resetModules();

    const mockGenerateReport = vi.fn();
    vi.doMock("../../src/lib/reports/report-generation", () => ({
      generateReport: mockGenerateReport,
    }));
    vi.doMock("../../src/lib/security/redis", () => ({
      isRedisAvailable: vi.fn().mockResolvedValue(true),
    }));
    vi.doMock("../../src/lib/security/client-ip", () => ({
      getClientIP: vi.fn().mockResolvedValue({ ipHash: "ip-hash-1" }),
    }));
    vi.doMock("../../src/lib/security/rate-limit", () => ({
      checkRateLimit: vi.fn().mockResolvedValue({ allowed: true, remaining: 9, retryAfter: 0 }),
    }));

    const { POST } = await import("../../src/app/api/reports/route");
    const workload = {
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

    const opKey = "11111111-1111-4111-8111-111111111111";

    mockGenerateReport.mockResolvedValueOnce({
      publicId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
      currentMonthlyCost: 10,
      optimizedMonthlyCost: 7,
      monthlySavings: 3,
      annualSavings: 36,
      savingsPercentage: 30,
      currency: "USD",
      createdAt: "2026-12-17T00:00:00.000Z",
      idempotencyKey: opKey,
      isNew: true,
      isPublished: false,
    });

    const firstRes = await POST(
      new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workloads: [workload], idempotencyKey: opKey }),
      })
    );

    expect(firstRes.status).toBe(201);
    const setCookie = firstRes.headers.get("Set-Cookie");
    expect(setCookie).toContain("tokenwise_sid=");

    const cookiePair = setCookie!.split(";")[0];

    mockGenerateReport.mockResolvedValueOnce({
      publicId: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
      currentMonthlyCost: 10,
      optimizedMonthlyCost: 7,
      monthlySavings: 3,
      annualSavings: 36,
      savingsPercentage: 30,
      currency: "USD",
      createdAt: "2026-12-17T00:00:00.000Z",
      idempotencyKey: opKey,
      isNew: false,
      isPublished: false,
    });

    const retryRes = await POST(
      new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookiePair },
        body: JSON.stringify({ workloads: [workload], idempotencyKey: opKey }),
      })
    );

    expect(retryRes.status).toBe(200);
    expect(mockGenerateReport.mock.calls[0][0].sessionIdHash).toBe(
      mockGenerateReport.mock.calls[1][0].sessionIdHash
    );

    // Same operation key with different payload rejects with 409 Conflict
    mockGenerateReport.mockRejectedValueOnce(
      new Error("Payload mismatch: existing report has different content than request")
    );

    const conflictRes = await POST(
      new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookiePair },
        body: JSON.stringify({ workloads: [{ ...workload, monthlyRequests: 500000 }], idempotencyKey: opKey }),
      })
    );

    expect(conflictRes.status).toBe(409);

    // Separate user session receives a distinct sessionIdHash
    mockGenerateReport.mockResolvedValueOnce({
      publicId: "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb",
      currentMonthlyCost: 10,
      optimizedMonthlyCost: 7,
      monthlySavings: 3,
      annualSavings: 36,
      savingsPercentage: 30,
      currency: "USD",
      createdAt: "2026-12-17T00:00:00.000Z",
      idempotencyKey: opKey,
      isNew: true,
      isPublished: false,
    });

    const secondUserRes = await POST(
      new Request("http://localhost:3000/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workloads: [workload], idempotencyKey: opKey }),
      })
    );

    expect(secondUserRes.status).toBe(201);
    expect(mockGenerateReport.mock.calls[3][0].sessionIdHash).not.toBe(
      mockGenerateReport.mock.calls[0][0].sessionIdHash
    );
  });
});
