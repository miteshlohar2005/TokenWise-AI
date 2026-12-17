// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockResendSend = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = {
      send: mockResendSend,
    };
  },
}));

describe("Transactional Email Service & HTML Escaping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    process.env.RESEND_API_KEY = "re_test_key_placeholder";
    process.env.NEXT_PUBLIC_APP_URL = "https://app.tokenwise.example";
  });

  it("escapes unsafe HTML characters to prevent script injection and preserves plain text readability", async () => {
    const { escapeHtml, generateHtmlEmail, generateTextEmail, sanitizeEmailValues } =
      await import("../../src/lib/email-service");

    expect(escapeHtml(`<script>alert("xss's & 1")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&#39;s &amp; 1&quot;)&lt;/script&gt;"
    );

    const sanitized = sanitizeEmailValues({
      currentMonthlyCost: 1200.5,
      optimizedMonthlyCost: 800.25,
      monthlySavings: 400.25,
      annualSavings: 4803,
      savingsPercentage: 33.34,
      recommendations: [`Switch to <img src=x onerror="alert(1)"> & save`],
      assumptions: [`Requires "verified" prefix >= 1,024 tokens`],
    });

    expect(sanitized.currentMonthlyCost).toBe("$1200.50");
    expect(sanitized.monthlySavings).toBe("$400.25");
    expect(sanitized.safeRecommendations[0]).not.toContain("<img");
    expect(sanitized.safeRecommendations[0]).toContain("&lt;img");

    const html = generateHtmlEmail({
      currentMonthlyCost: sanitized.currentMonthlyCost,
      optimizedMonthlyCost: sanitized.optimizedMonthlyCost,
      monthlySavings: sanitized.monthlySavings,
      annualSavings: sanitized.annualSavings,
      savingsPercentage: sanitized.savingsPercentage,
      recommendations: sanitized.safeRecommendations,
      assumptions: sanitized.safeAssumptions,
      reportPublicId: undefined,
      brandName: "TokenWise AI",
    });

    expect(html).not.toContain("<img");
    expect(html).not.toContain("/reports/");

    const text = generateTextEmail({
      currentMonthlyCost: sanitized.currentMonthlyCost,
      optimizedMonthlyCost: sanitized.optimizedMonthlyCost,
      monthlySavings: sanitized.monthlySavings,
      annualSavings: sanitized.annualSavings,
      savingsPercentage: sanitized.savingsPercentage,
      recommendations: ["Use caching & batch APIs"],
      assumptions: ["50% hit rate"],
      reportPublicId: "22222222-2222-4222-8222-222222222222",
      brandName: "TokenWise AI",
    });

    expect(text).toContain("https://app.tokenwise.example/reports/22222222-2222-4222-8222-222222222222");
    expect(text).toContain("Use caching & batch APIs");
  });

  it("invokes Resend SDK with replyTo and idempotencyKey and throws cleanly on provider error", async () => {
    const { sendReportEmail } = await import("../../src/lib/email-service");

    mockResendSend.mockResolvedValueOnce({ data: { id: "email_123" }, error: null });

    const sent = await sendReportEmail({
      recipientEmail: "Dev@Example.COM ",
      reportPublicId: "22222222-2222-4222-8222-222222222222",
      includePublicLink: true,
      idempotencyKey: "idem-key-1",
      currentMonthlyCost: 500,
      optimizedMonthlyCost: 300,
      monthlySavings: 200,
      annualSavings: 2400,
      savingsPercentage: 40,
      recommendations: ["Enable prompt caching"],
      assumptions: ["Rates verified"],
      isNewReport: true,
    });

    expect(sent.deliveryId).toBe("email_123");
    expect(sent.deliveryStatus).toBe("sent");
    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ["dev@example.com"],
        replyTo: expect.any(String),
        html: expect.stringContaining("/reports/22222222-2222-4222-8222-222222222222"),
      }),
      { idempotencyKey: "idem-key-1" }
    );

    mockResendSend.mockResolvedValueOnce({
      data: null,
      error: { message: "Domain unverified" },
    });

    await expect(
      sendReportEmail({
        recipientEmail: "dev@example.com",
        idempotencyKey: "idem-key-2",
        currentMonthlyCost: 500,
        optimizedMonthlyCost: 300,
        monthlySavings: 200,
        annualSavings: 2400,
        savingsPercentage: 40,
        recommendations: [],
        assumptions: [],
        isNewReport: false,
      })
    ).rejects.toThrow("Failed to send transactional email");
  });
});
