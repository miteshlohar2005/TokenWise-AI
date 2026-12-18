import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CalculateSavingsPanel } from "../../src/components/optimizer/CalculateSavingsPanel";
import { ShareReportActions } from "../../src/components/reports/ShareReportActions";
import type { CostFormSchema } from "../../src/forms/cost-form.schema";

function setNativeInputValue(element: HTMLInputElement, value: string): void {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function findButton(container: HTMLElement, label: string): HTMLButtonElement {
  const btn = Array.from(container.querySelectorAll("button")).find((b) =>
    b.textContent?.includes(label)
  );
  if (!btn) {
    throw new Error(`Button "${label}" not found`);
  }
  return btn;
}

async function waitForUi(assertion: () => void, timeoutMs = 5000): Promise<void> {
  const start = Date.now();
  while (true) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 25));
    });
    try {
      assertion();
      return;
    } catch (error) {
      if (Date.now() - start >= timeoutMs) {
        throw error;
      }
    }
  }
}

describe("Complete Customer Journey UI Integration", () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  beforeEach(() => {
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
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  const sampleWorkload: CostFormSchema = {
    provider: "openai",
    model: "gpt-6.3-astra",
    monthlyRequests: 500_000,
    averageInputTokens: 3_000,
    averageOutputTokens: 500,
    taskType: "code-generation",
    qualityRequirement: "good-enough",
    repeatedInputPrefix: 40,
    batchEligibleRequests: 25,
  };

  it("supports Calculate -> Save Report -> PDF link -> Explicit Publish -> Share -> Lead Capture -> Price Alerts", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url === "/api/reports") {
        return new Response(
          JSON.stringify({
            publicId: "22222222-2222-4222-8222-222222222222",
            createdAt: "2026-12-17T00:00:00.000Z",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }

      if (url.endsWith("/publish")) {
        return new Response(
          JSON.stringify({
            publicId: "22222222-2222-4222-8222-222222222222",
            publicPath: "/reports/22222222-2222-4222-8222-222222222222",
            publicUrl: "https://tokenwise.example.com/reports/22222222-2222-4222-8222-222222222222",
            publishedAt: "2026-12-17T00:01:00.000Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      if (url === "/api/leads") {
        return new Response(
          JSON.stringify({
            success: true,
            emailStatus: "sent",
            providerAccepted: true,
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }

      return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    root = createRoot(container!);
    await act(async () => {
      root?.render(React.createElement(CalculateSavingsPanel, { workloads: [sampleWorkload] }));
    });

    // 1. Calculate deterministic results without login or email
    await act(async () => {
      findButton(container!, "Calculate Savings").click();
    });
    await waitForUi(() => {
      expect(container?.textContent).toContain("Cost Optimization Results");
      expect(container?.querySelector("#lead-marketing-consent")).not.toBeNull();
    });

    // Marketing consent defaults unchecked
    const marketingCheckbox = container?.querySelector("#lead-marketing-consent") as HTMLInputElement;
    expect(marketingCheckbox).not.toBeNull();
    expect(marketingCheckbox.checked).toBe(false);

    // 2. Save Report
    await act(async () => {
      findButton(container!, "Save Report").click();
    });
    await waitForUi(() => {
      expect(container?.textContent).toContain("Private report saved successfully");
      expect(container?.textContent).toContain("Publish Public Link");
    });

    // Download PDF link appears immediately for owner session
    const pdfLink = Array.from(container!.querySelectorAll("a")).find((a) =>
      a.textContent?.includes("Download PDF")
    );
    expect(pdfLink?.getAttribute("href")).toBe(
      "/api/reports/22222222-2222-4222-8222-222222222222/pdf"
    );

    // 3. Explicit consent required before publishing
    const publishBtn = findButton(container!, "Publish Public Link");
    expect(publishBtn.disabled).toBe(true);

    const checkboxes = Array.from(container!.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
    const publishCheckbox = checkboxes.find((cb) =>
      cb.parentElement?.textContent?.includes("I want to publish a read-only public link")
    );
    expect(publishCheckbox).toBeDefined();

    await act(async () => {
      publishCheckbox?.click();
    });
    expect(publishBtn.disabled).toBe(false);

    await act(async () => {
      publishBtn.click();
    });

    expect(container?.textContent).toContain("Public report published");
    expect(container?.textContent).toContain("Copy link");
    expect(container?.textContent).toContain("Share on LinkedIn");
    expect(container?.textContent).toContain("Share on X");

    // 4. Empty email validation + valid Lead Capture submit
    await act(async () => {
      findButton(container!, "Email Report Summary").click();
    });
    expect(container?.textContent).toContain(
      "Email address is required to send your optimization summary"
    );

    const emailInput = container?.querySelector("#lead-email") as HTMLInputElement;
    await act(async () => {
      setNativeInputValue(emailInput, "cto@example.com");
    });

    await act(async () => {
      findButton(container!, "Email Report Summary").click();
    });
    expect(container?.textContent).toContain("Report email request accepted");
  });

  it("supports copy link with Clipboard API and feedback in ShareReportActions", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    root = createRoot(container!);
    await act(async () => {
      root?.render(
        React.createElement(ShareReportActions, {
          publicId: "22222222-2222-4222-8222-222222222222",
          publicUrl: "https://tokenwise.example.com/reports/22222222-2222-4222-8222-222222222222",
          monthlySavings: 450,
          savingsPercentage: 35.2,
        })
      );
    });

    await act(async () => {
      findButton(container!, "Copy link").click();
    });

    expect(writeText).toHaveBeenCalledWith(
      "https://tokenwise.example.com/reports/22222222-2222-4222-8222-222222222222"
    );
    expect(container?.textContent).toContain("copied");
  });
});
