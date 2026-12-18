import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessCTA } from "../../src/components/results/BusinessCTA";
import { UnsubscribeClient } from "../../src/components/alerts/UnsubscribeClient";
import { DuplicateRecordError } from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  isRedisAvailable: vi.fn(),
  getClientIP: vi.fn(),
  checkRateLimit: vi.fn(),
  checkSupabaseStatus: vi.fn(),
  createSubscription: vi.fn(),
  getReportByPublicId: vi.fn(),
  unsubscribeByTokenHash: vi.fn(),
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
vi.mock("../../src/lib/supabase-client", () => ({
  checkSupabaseStatus: mocks.checkSupabaseStatus,
}));
vi.mock("../../src/lib/repositories/reports-repository", () => ({
  reportsRepository: {
    getByPublicId: mocks.getReportByPublicId,
  },
}));
vi.mock("../../src/lib/repositories/price-alert-subscriptions-repository", () => ({
  priceAlertSubscriptionsRepository: {
    create: mocks.createSubscription,
    unsubscribeByTokenHash: mocks.unsubscribeByTokenHash,
  },
}));

describe("Business CTA Thresholds, Price Alerts & Secure Unsubscribe", () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isRedisAvailable.mockResolvedValue(true);
    mocks.getClientIP.mockResolvedValue({ ipHash: "ip-hash" });
    mocks.checkRateLimit.mockResolvedValue({ allowed: true, remaining: 5, retryAfter: 0 });
    mocks.checkSupabaseStatus.mockResolvedValue({
      configured: true,
      apiReachable: true,
      schemaVerified: true,
    });
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
      root = null;
    }
    container?.remove();
    container = null;
    vi.unstubAllGlobals();
  });

  const renderElement = async (el: React.ReactElement) => {
    if (!container) throw new Error("Container missing");
    if (!root) {
      root = createRoot(container);
    }
    await act(async () => {
      root?.render(el);
    });
  };

  describe("BusinessCTA strict threshold checks (0, 49.99, 50, 1000, 1000.01)", () => {
    it("shows low-savings + price alert form at $0 and $49.99", async () => {
      await renderElement(
        React.createElement(BusinessCTA, { monthlySavings: 0, monthlySavingsBeforeMeterline: 0 })
      );
      expect(container?.textContent).toContain("Modest optimization headroom");
      expect(container?.textContent).toContain("Notify me of rate drops");

      await renderElement(
        React.createElement(BusinessCTA, {
          monthlySavings: 49.99,
          monthlySavingsBeforeMeterline: 35,
        })
      );
      expect(container?.textContent).toContain("Modest optimization headroom");
      expect(container?.textContent).toContain("Notify me of rate drops");
    });

    it("shows standard actionable recommendations at $50 and $1,000 inclusive", async () => {
      await renderElement(
        React.createElement(BusinessCTA, { monthlySavings: 50, monthlySavingsBeforeMeterline: 40 })
      );
      expect(container?.textContent).toContain("Actionable savings");
      expect(container?.textContent).not.toContain("Request Meterline Consultation");
      expect(container?.textContent).not.toContain("Modest optimization headroom");

      await renderElement(
        React.createElement(BusinessCTA, {
          monthlySavings: 1000,
          monthlySavingsBeforeMeterline: 800,
        })
      );
      expect(container?.textContent).toContain("Actionable savings");
      expect(container?.textContent).not.toContain("Request Meterline Consultation");
    });

    it("shows Meterline consultation CTA at $1,000.01", async () => {
      await renderElement(
        React.createElement(BusinessCTA, {
          monthlySavings: 1000.01,
          monthlySavingsBeforeMeterline: 850,
        })
      );
      expect(container?.textContent).toContain("High-impact savings");
      const consultBtn = Array.from(container!.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Request Meterline Consultation")
      );
      expect(consultBtn).toBeDefined();

      await act(async () => {
        consultBtn?.click();
      });
      expect(container?.textContent).toContain("Interest noted");
    });
  });

  describe("Price alert subscription & snapshot diff comparator", () => {
    it("requires explicit consent, blocks duplicate subscriptions, and stores only SHA-256 token hash", async () => {
      const { POST } = await import("../../src/app/api/price-alerts/route");

      const noConsentRes = await POST(
        new Request("http://localhost:3000/api/price-alerts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "user@example.com", consent: false }),
        })
      );
      expect(noConsentRes.status).toBe(400);

      mocks.createSubscription.mockResolvedValueOnce({
        id: "sub-1",
        status: "active",
      });

      const okRes = await POST(
        new Request("http://localhost:3000/api/price-alerts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "USER@Example.com",
            consent: true,
            providerPreferences: ["openai", "openai"],
          }),
        })
      );

      expect(okRes.status).toBe(201);
      const createArg = mocks.createSubscription.mock.calls[0][0];
      expect(createArg.email).toBe("user@example.com");
      expect(createArg.providerPreferences).toEqual(["openai"]);
      expect(createArg.unsubscribeTokenHash).toMatch(/^[0-9a-f]{64}$/);
      const okJson = await okRes.json();
      expect(JSON.stringify(okJson)).not.toContain(createArg.unsubscribeTokenHash);

      mocks.createSubscription.mockRejectedValueOnce(new DuplicateRecordError("dup"));
      const dupRes = await POST(
        new Request("http://localhost:3000/api/price-alerts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "user@example.com", consent: true }),
        })
      );
      expect(dupRes.status).toBe(409);
    });

    it("detects changed provider pricing deterministically for alert evaluation", async () => {
      const { comparePricingSnapshotsForAlerts } = await import(
        "../../src/lib/alerts/price-alert-service"
      );
      const { pricingRegistry } = await import("../../src/lib/pricing/registry");

      const gpt62Sol = pricingRegistry.getModel("gpt-6.2-sol", "openai")!;
      const prev = { "gpt-6.2-sol": { ...gpt62Sol, inputPricePerMillion: 5.0 } };
      const curr = { "gpt-6.2-sol": gpt62Sol };

      const changes = comparePricingSnapshotsForAlerts(prev, curr, {
        providers: ["openai"],
      });
      expect(changes).toHaveLength(1);
      expect(changes[0].direction).toBe("decreased");
      expect(changes[0].currentInputPricePerMillion).toBe(gpt62Sol.inputPricePerMillion);
    });
  });

  describe("Secure Unsubscribe GET/POST and Confirmation UI", () => {
    it("never mutates on GET, requires confirmation POST, and avoids disclosing email", async () => {
      const { GET, POST } = await import("../../src/app/api/price-alerts/unsubscribe/route");

      const getRes = await GET();
      expect(getRes.status).toBe(200);
      expect(mocks.unsubscribeByTokenHash).not.toHaveBeenCalled();

      const validRawToken = "a".repeat(64);
      mocks.unsubscribeByTokenHash.mockResolvedValueOnce("unsubscribed");

      const postRes = await POST(
        new Request("http://localhost:3000/api/price-alerts/unsubscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: validRawToken }),
        })
      );
      expect(postRes.status).toBe(200);
      const json = await postRes.json();
      expect(json.status).toBe("unsubscribed");
      expect(JSON.stringify(json)).not.toContain("@");

      mocks.unsubscribeByTokenHash.mockResolvedValueOnce("not_found");
      const notFoundRes = await POST(
        new Request("http://localhost:3000/api/price-alerts/unsubscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token: "b".repeat(64) }),
        })
      );
      expect(notFoundRes.status).toBe(404);
    });

    it("renders confirmation UI that submits POST only on button click", async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          status: "unsubscribed",
          message: "You have been unsubscribed from price alerts.",
        }),
      });
      vi.stubGlobal("fetch", fetchMock);

      await renderElement(React.createElement(UnsubscribeClient, { token: "c".repeat(64) }));
      expect(fetchMock).not.toHaveBeenCalled();

      const confirmBtn = Array.from(container!.querySelectorAll("button")).find((b) =>
        b.textContent?.includes("Confirm Unsubscribe")
      );
      await act(async () => {
        confirmBtn?.click();
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(container?.textContent).toContain("Unsubscribe confirmed");
    });
  });
});
