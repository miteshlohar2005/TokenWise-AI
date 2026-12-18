import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OptimizerWorkspace } from "../../src/components/optimizer/OptimizerWorkspace";
import { WORKSPACE_STORAGE_KEY } from "../../src/lib/storage";

function setNativeValue(
  element: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  value: string
): void {
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");
  descriptor?.set?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function findButtonByText(container: HTMLElement, text: string): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll("button"));
  const found = buttons.find((btn) => btn.textContent?.includes(text));
  if (!found) {
    throw new Error(`Button containing "${text}" not found`);
  }
  return found;
}

describe("AIWorkloadIntake Integration in OptimizerWorkspace", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    localStorage.clear();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("displays both input modes, opens Describe with AI textarea, and preserves manual input when switching back", async () => {
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    const manualBtn = findButtonByText(container, "Manual Entry");
    const aiBtn = findButtonByText(container, "Describe with AI");
    expect(manualBtn).toBeTruthy();
    expect(aiBtn).toBeTruthy();

    // Edit manual input
    const requestsInput = container.querySelector("#monthlyRequests") as HTMLInputElement;
    await act(async () => {
      setNativeValue(requestsInput, "42000");
    });
    expect(requestsInput.value).toBe("42000");

    // Switch to Describe with AI
    await act(async () => {
      aiBtn.click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.querySelector("#ai-description")).not.toBeNull();
        },
        { timeout: 5000 }
      );
    });

    const textarea = container.querySelector("#ai-description") as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(container.textContent).toContain("0/4000 characters");
    expect(container.textContent).toContain("Example:");
    expect(findButtonByText(container, "Extract Workloads")).toBeTruthy();

    // Switch back to Manual Entry and verify value is preserved
    await act(async () => {
      findButtonByText(container, "Manual Entry").click();
    });

    const requestsInputAfter = container.querySelector(
      "#monthlyRequests"
    ) as HTMLInputElement;
    expect(requestsInputAfter.value).toBe("42000");
  });

  it("appends confirmed AI workloads without overwriting existing workloads or auto-calculating savings", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        workloads: [
          {
            provider: "anthropic",
            providerStatus: { status: "provided" },
            model: "claude-haiku-5-5",
            modelStatus: { status: "provided" },
            monthlyRequests: 50000,
            monthlyRequestsStatus: { status: "provided" },
            averageInputTokens: 1500,
            averageInputTokensStatus: { status: "inferred", explanation: "Estimated from chat length" },
            averageOutputTokens: 300,
            averageOutputTokensStatus: { status: "inferred" },
            taskType: "chat",
            taskTypeStatus: { status: "provided" },
            qualityRequirement: "good-enough",
            qualityRequirementStatus: { status: "inferred" },
            repeatedInputPrefix: 25,
            repeatedInputPrefixStatus: { status: "provided" },
            batchEligibleRequests: 0,
            batchEligibleRequestsStatus: { status: "missing" },
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    // Add 1 manual workload first
    await act(async () => {
      findButtonByText(container, "Add workload").click();
    });
    expect(container.textContent).toContain("Configured Workloads (1)");

    // Switch to Describe with AI and extract
    await act(async () => {
      findButtonByText(container, "Describe with AI").click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.querySelector("#ai-description")).not.toBeNull();
        },
        { timeout: 5000 }
      );
    });

    const textarea = container.querySelector("#ai-description") as HTMLTextAreaElement;
    await act(async () => {
      setNativeValue(
        textarea,
        "We run Claude Haiku 5.5 for chat with 50,000 requests per month."
      );
    });

    await act(async () => {
      findButtonByText(container, "Extract Workloads").click();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/extract-workloads",
      expect.objectContaining({ method: "POST" })
    );

    // Review UI shows Provided / Inferred / Missing indicators
    expect(container.textContent).toContain("Review Extracted Workloads (1)");
    expect(container.textContent).toContain("Provided");
    expect(container.textContent).toContain("Inferred");
    expect(container.textContent).toContain("Missing");

    // Confirm and add
    const confirmBtn = findButtonByText(container, "Confirm and Add Workloads");
    expect(confirmBtn.disabled).toBe(false);
    await act(async () => {
      confirmBtn.click();
    });

    // Existing workload preserved + new AI workload appended, saved in localStorage, no auto-calculation
    expect(container.textContent).toContain("Configured Workloads (2)");
    expect(container.textContent).toContain("gpt-6.2-sol");
    expect(container.textContent).toContain("claude-haiku-5-5");
    expect(container.textContent).not.toContain("Cost Optimization Results");

    const persisted = JSON.parse(localStorage.getItem(WORKSPACE_STORAGE_KEY) || "{}");
    expect(persisted.workloads).toHaveLength(2);
    expect(persisted.workloads[1]).toMatchObject({
      provider: "anthropic",
      model: "claude-haiku-5-5",
      monthlyRequests: 50000,
    });

    // Remount workspace cleanly and confirm persisted AI workload restores across reload
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });
    expect(container.textContent).toContain("Configured Workloads (2)");
    expect(container.textContent).toContain("claude-haiku-5-5");
  });

  it("blocks invalid or unconfirmed AI workloads and supports error fallback", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          error: "AI extraction service is temporarily unavailable. Please try manual entry instead.",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workloads: [
            {
              provider: "openai",
              providerStatus: { status: "provided" },
              model: "gpt-4o",
              modelStatus: { status: "provided" },
              monthlyRequests: null,
              monthlyRequestsStatus: { status: "missing" },
              averageInputTokens: 1000,
              averageInputTokensStatus: { status: "inferred" },
              averageOutputTokens: 200,
              averageOutputTokensStatus: { status: "inferred" },
              taskType: "chat",
              taskTypeStatus: { status: "provided" },
              qualityRequirement: "good-enough",
              qualityRequirementStatus: { status: "inferred" },
              repeatedInputPrefix: 0,
              repeatedInputPrefixStatus: { status: "missing" },
              batchEligibleRequests: 0,
              batchEligibleRequestsStatus: { status: "missing" },
            },
          ],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    await act(async () => {
      findButtonByText(container, "Describe with AI").click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.querySelector("#ai-description")).not.toBeNull();
        },
        { timeout: 5000 }
      );
    });

    const textarea = container.querySelector("#ai-description") as HTMLTextAreaElement;
    await act(async () => {
      setNativeValue(textarea, "OpenAI GPT-4o chat traffic");
    });

    // 1. Unavailable service shows alert and does not add workloads
    await act(async () => {
      findButtonByText(container, "Extract Workloads").click();
    });
    expect(container.textContent).toContain("temporarily unavailable");
    expect(container.textContent).toContain("Configured Workloads (0)");

    // 2. Extraction with missing monthlyRequests disables Confirm until edited
    await act(async () => {
      findButtonByText(container, "Extract Workloads").click();
    });

    const confirmBtn = findButtonByText(container, "Confirm and Add Workloads");
    expect(confirmBtn.disabled).toBe(true);
    expect(container.textContent).toContain("Configured Workloads (0)");

    // Cancelling discards unconfirmed extraction without adding to Configured Workloads
    await act(async () => {
      findButtonByText(container, "Cancel").click();
    });
    expect(container.textContent).toContain("Configured Workloads (0)");
  });
});
