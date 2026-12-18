// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { optimizePortfolio } from "../../src/lib/cost-engine/optimizer";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  getPublicReportByPublicId: vi.fn(),
  getByPublicId: vi.fn(),
  publishReport: vi.fn(),
  readVerifiedSession: vi.fn(),
  isReportOwner: vi.fn(),
}));

vi.mock("../../src/lib/repositories/reports-repository", () => ({
  reportsRepository: {
    getPublicReportByPublicId: mocks.getPublicReportByPublicId,
    getByPublicId: mocks.getByPublicId,
    publishReport: mocks.publishReport,
  },
}));

vi.mock("../../src/lib/security/session", () => ({
  readVerifiedSession: mocks.readVerifiedSession,
  isReportOwner: mocks.isReportOwner,
}));

const PUBLIC_ID = "22222222-2222-4222-8222-222222222222";
const sampleWorkload = {
  provider: "openai" as const,
  model: "gpt-6.3-astra" as const,
  monthlyRequests: 200_000,
  averageInputTokens: 3000,
  averageOutputTokens: 500,
  taskType: "code-generation" as const,
  qualityRequirement: "good-enough" as const,
  repeatedInputPrefix: 45,
  batchEligibleRequests: 20,
};

function buildStoredReport(isPublished: boolean) {
  const result = optimizePortfolio([sampleWorkload, sampleWorkload, sampleWorkload, sampleWorkload]);
  return {
    id: "internal-db-id-11111111",
    public_id: PUBLIC_ID,
    workloads: [sampleWorkload, sampleWorkload, sampleWorkload, sampleWorkload],
    optimization_result: result as unknown as Record<string, unknown>,
    pricing_snapshot_version: "2026-12-17",
    pricing_snapshot: { registryVersion: "2026-12-17", models: {} },
    current_monthly_cost: result.currentMonthlyCost,
    optimized_monthly_cost: result.optimizedMonthlyCost,
    monthly_savings: result.monthlySavings,
    annual_savings: result.annualSavings,
    savings_percentage: result.savingsPercentage,
    currency: "USD",
    created_at: "2026-12-17T00:00:00.000Z",
    updated_at: "2026-12-17T00:00:00.000Z",
    idempotency_key: "secret-idem-key",
    session_id_hash: "owner-session-hash",
    canonical_workload_fingerprint: "a".repeat(64),
    pricing_snapshot_fingerprint: "b".repeat(64),
    calculation_engine_version: "1.0.0",
    is_published: isPublished,
    published_at: isPublished ? "2026-12-17T01:00:00.000Z" : null,
  };
}

describe("Public Reports, Nested Exclusion, PDF & Open Graph", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "https://tokenwise.example.com";
  });

  it("strips nested private metadata via sanitizePublicReport allowlist", async () => {
    const { sanitizePublicReport } = await import(
      "../../src/lib/reports/public-report-service"
    );
    const stored = buildStoredReport(true);
    const withLeakedFields = {
      ...stored,
      email: "private@example.com",
      companyName: "Secret Corp",
      rawDescription: "Confidential AI prompt dump",
      unsubscribeTokenHash: "deadbeef".repeat(8),
      workloads: stored.workloads.map((w) => ({
        ...w,
        companyName: "Nested Secret Corp",
        rawDescription: "Nested private prompt",
      })),
      optimization_result: {
        ...stored.optimization_result,
        secretSessionToken: "do-not-expose",
        workloads: (stored.optimization_result.workloads as Array<Record<string, unknown>>).map(
          (w) => ({
            ...w,
            internalCustomerEmail: "nested-leak@example.com",
          })
        ),
      },
    };

    const sanitized = sanitizePublicReport(withLeakedFields);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain("private@example.com");
    expect(serialized).not.toContain("Secret Corp");
    expect(serialized).not.toContain("Confidential AI prompt dump");
    expect(serialized).not.toContain("internal-db-id-11111111");
    expect(serialized).not.toContain("owner-session-hash");
    expect(serialized).not.toContain("secret-idem-key");
    expect(serialized).not.toContain("deadbeef");
    expect(serialized).not.toContain("nested-leak@example.com");
    expect(serialized).not.toContain("do-not-expose");
  });

  it("enforces owner authorization on POST /publish and rejects unpublished/invalid reports with 404", async () => {
    const { POST: publishPOST } = await import(
      "../../src/app/api/reports/[publicId]/publish/route"
    );
    const { GET: publicGET } = await import(
      "../../src/app/api/reports/[publicId]/route"
    );

    // Unauthenticated publish attempt -> 401
    mocks.readVerifiedSession.mockResolvedValueOnce(null);
    const unauthRes = await publishPOST(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(unauthRes.status).toBe(401);

    // Non-owner session -> 403
    mocks.readVerifiedSession.mockResolvedValueOnce({ sessionIdHash: "attacker" });
    mocks.publishReport.mockResolvedValueOnce({ status: "forbidden" });
    const forbiddenRes = await publishPOST(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(forbiddenRes.status).toBe(403);

    // Owner session -> 200 with canonical publicUrl
    mocks.readVerifiedSession.mockResolvedValueOnce({ sessionIdHash: "owner-session-hash" });
    mocks.publishReport.mockResolvedValueOnce({
      status: "published",
      report: buildStoredReport(true),
      alreadyPublished: false,
    });
    const publishRes = await publishPOST(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(publishRes.status).toBe(200);
    const pubJson = await publishRes.json();
    expect(pubJson.publicUrl).toBe(`https://tokenwise.example.com/reports/${PUBLIC_ID}`);

    // Unpublished/missing report on public GET -> 404
    mocks.getPublicReportByPublicId.mockResolvedValueOnce(null);
    const unpubRes = await publicGET(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(unpubRes.status).toBe(404);

    // Invalid UUID -> 404 without hitting repository
    const invalidRes = await publicGET(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: "not-a-uuid" }),
    });
    expect(invalidRes.status).toBe(404);
  });

  it("generates real multi-page PDF binaries and enforces PDF download authorization", async () => {
    const { GET: pdfGET } = await import(
      "../../src/app/api/reports/[publicId]/pdf/route"
    );

    // Unpublished report requested by non-owner -> 404
    mocks.readVerifiedSession.mockResolvedValueOnce({ sessionIdHash: "outsider" });
    mocks.getByPublicId.mockResolvedValueOnce(buildStoredReport(false));
    mocks.isReportOwner.mockReturnValueOnce(false);

    const deniedPdf = await pdfGET(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(deniedPdf.status).toBe(404);

    // Unpublished report requested by owner -> 200 real multi-page PDF
    mocks.readVerifiedSession.mockResolvedValueOnce({ sessionIdHash: "owner-session-hash" });
    mocks.getByPublicId.mockResolvedValueOnce(buildStoredReport(false));
    mocks.isReportOwner.mockReturnValueOnce(true);

    const ownerPdf = await pdfGET(new Request("http://localhost:3000"), {
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(ownerPdf.status).toBe(200);
    expect(ownerPdf.headers.get("Content-Type")).toBe("application/pdf");
    expect(ownerPdf.headers.get("Content-Disposition")).toContain(
      'filename="tokenwise-report-22222222.pdf"'
    );
    expect(ownerPdf.headers.get("Cache-Control")).toBe("private, no-store");

    const bytes = new Uint8Array(await ownerPdf.arrayBuffer());
    const headerStr = new TextDecoder().decode(bytes.slice(0, 8));
    expect(headerStr.startsWith("%PDF-")).toBe(true);
    expect(bytes.length).toBeGreaterThan(1500);
  });

  it("generates dynamic metadata and 1200x630 Open Graph PNG for published reports, hiding private reports", async () => {
    const { generateMetadata } = await import(
      "../../src/app/reports/[publicId]/page"
    );
    const { default: generateOgImage, size } = await import(
      "../../src/app/reports/[publicId]/opengraph-image"
    );
    const { sanitizePublicReport } = await import(
      "../../src/lib/reports/public-report-service"
    );

    expect(size).toEqual({ width: 1200, height: 630 });

    // Private / missing report metadata hides values and sets noindex
    mocks.getPublicReportByPublicId.mockResolvedValueOnce(null);
    const missingMeta = await generateMetadata({
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(missingMeta.robots).toEqual({ index: false, follow: false });

    // Private OG route returns 404
    mocks.getPublicReportByPublicId.mockResolvedValueOnce(null);
    const privateOg = await generateOgImage({
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(privateOg.status).toBe(404);

    // Published report returns full metadata + canonical + Twitter + PNG ImageResponse
    const publicPayload = sanitizePublicReport(buildStoredReport(true));
    mocks.getPublicReportByPublicId.mockResolvedValue(publicPayload);

    const meta = await generateMetadata({
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(meta.alternates?.canonical).toBe(
      `https://tokenwise.example.com/reports/${PUBLIC_ID}`
    );
    expect(meta.openGraph?.title).toContain("TokenWise AI Report");
    expect(String(meta.twitter?.description)).toContain("optimization");

    const ogResponse = await generateOgImage({
      params: Promise.resolve({ publicId: PUBLIC_ID }),
    });
    expect(ogResponse.status).toBe(200);
    expect(ogResponse.headers.get("content-type")).toContain("image/png");
  });
});
