import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { OptimizerWorkspace } from "../../src/components/optimizer/OptimizerWorkspace";
import { BusinessCTA } from "../../src/components/results/BusinessCTA";
import type { CostFormSchema } from "../../src/forms/cost-form.schema";
import { optimizePortfolio } from "../../src/lib/cost-engine/optimizer";
import {
  WORKSPACE_SCHEMA_VERSION,
  WORKSPACE_STORAGE_KEY,
  createDefaultWorkload,
} from "../../src/lib/storage";

function setNativeValue(element: HTMLInputElement | HTMLSelectElement, value: string): void {
  const prototype =
    element instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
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

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

describe("Optimizer End-to-End UI Integration", () => {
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
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("enables Calculate Savings after adding a workload, runs the production engine, and renders compact tokens", async () => {
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    const calcBtnBefore = findButtonByText(container, "Calculate Savings");
    expect(calcBtnBefore.disabled).toBe(true);

    // Configure the target test workload: OpenAI gpt-6.3-astra, 1,000,000 req, 2,000 in, 500 out, chat, good-enough, 40% prefix, 30% batch
    await act(async () => {
      setNativeValue(container.querySelector("#provider") as HTMLSelectElement, "openai");
    });
    await act(async () => {
      setNativeValue(container.querySelector("#model") as HTMLSelectElement, "gpt-6.3-astra");
      setNativeValue(
        container.querySelector("#monthlyRequests") as HTMLInputElement,
        "1000000"
      );
      setNativeValue(
        container.querySelector("#averageInputTokens") as HTMLInputElement,
        "2000"
      );
      setNativeValue(
        container.querySelector("#averageOutputTokens") as HTMLInputElement,
        "500"
      );
      setNativeValue(container.querySelector("#taskType") as HTMLSelectElement, "chat");
      setNativeValue(
        container.querySelector("#qualityRequirement") as HTMLSelectElement,
        "good-enough"
      );
      setNativeValue(
        container.querySelector("#repeatedInputPrefix") as HTMLInputElement,
        "40"
      );
      setNativeValue(
        container.querySelector("#batchEligibleRequests") as HTMLInputElement,
        "30"
      );
    });

    await act(async () => {
      findButtonByText(container, "Add workload").click();
    });

    // Verify compact token display fixes overflow (2.5B) while keeping full title tooltip
    expect(container.textContent).toContain("2.5B");
    expect(container.innerHTML).toContain("2,500,000,000");

    const calcBtnAfter = findButtonByText(container, "Calculate Savings");
    expect(calcBtnAfter.disabled).toBe(false);

    await act(async () => {
      calcBtnAfter.click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.textContent).toContain("Cost Optimization Results");
          expect(container.textContent).toContain("Suitable Alternative Models");
        },
        { timeout: 5000 }
      );
    });

    const expectedWorkload: CostFormSchema = {
      provider: "openai",
      model: "gpt-6.3-astra",
      monthlyRequests: 1_000_000,
      averageInputTokens: 2000,
      averageOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good-enough",
      repeatedInputPrefix: 40,
      batchEligibleRequests: 30,
    };
    const expectedResult = optimizePortfolio([expectedWorkload]);

    const text = container.textContent ?? "";
    expect(text).toContain("Cost Optimization Results");
    expect(text).toContain(formatUsd(expectedResult.currentMonthlyCost));
    expect(text).toContain(formatUsd(expectedResult.optimizedMonthlyCostBeforeMeterline));
    expect(text).toContain(formatUsd(expectedResult.meterlineDiscountAmount));
    expect(text).toContain(formatUsd(expectedResult.optimizedMonthlyCost));
    expect(text).toContain(formatUsd(expectedResult.monthlySavings));
    expect(text).toContain("Monthly Cost Comparison");
    expect(text).toContain("Suitable Alternative Models");
    expect(text).toContain(expectedResult.alternativeModels[0]?.displayName ?? "GPT-6.2 Sol");
    expect(text).toContain("Verified Pricing Sources");
    expect(text).toContain("Skipped Optimization Reasons");
  });

  it("aggregates multiple workloads, invalidates stale results on edit, and clears on reset", async () => {
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    // Add first workload (default gpt-4o-mini)
    await act(async () => {
      findButtonByText(container, "Add workload").click();
    });

    await act(async () => {
      findButtonByText(container, "Calculate Savings").click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.textContent).toContain("Cost Optimization Results");
        },
        { timeout: 5000 }
      );
    });
    expect(container.textContent).toContain("Calculated across 1 workload.");

    // Duplicating a workload invalidates stale results
    const duplicateBtn = container.querySelector(
      'button[aria-label="Duplicate workload 1"]'
    ) as HTMLButtonElement;
    await act(async () => {
      duplicateBtn.click();
    });

    expect(container.textContent).not.toContain("Cost Optimization Results");

    // Re-calculate across 2 workloads and verify aggregated production engine total
    await act(async () => {
      findButtonByText(container, "Calculate Savings").click();
    });

    await act(async () => {
      await vi.waitFor(
        () => {
          expect(container.textContent).toContain("Calculated across 2 workloads.");
        },
        { timeout: 5000 }
      );
    });

    const singleWorkload: CostFormSchema = {
      provider: "openai",
      model: "gpt-6.2-sol",
      monthlyRequests: 10000,
      averageInputTokens: 1200,
      averageOutputTokens: 400,
      taskType: "chat",
      qualityRequirement: "good-enough",
      repeatedInputPrefix: 0,
      batchEligibleRequests: 0,
    };
    const aggregated = optimizePortfolio([singleWorkload, singleWorkload]);

    expect(container.textContent).toContain("Calculated across 2 workloads.");
    expect(container.textContent).toContain(formatUsd(aggregated.currentMonthlyCost));
    expect(container.textContent).toContain(formatUsd(aggregated.optimizedMonthlyCost));

    // Resetting workspace clears workloads and calculated results
    await act(async () => {
      findButtonByText(container, "Reset workspace").click();
    });
    await act(async () => {
      findButtonByText(container, "Confirm reset").click();
    });

    expect(container.textContent).not.toContain("Cost Optimization Results");
    expect(container.textContent).toContain("No workloads added yet");
    expect(findButtonByText(container, "Calculate Savings").disabled).toBe(true);
  });

  it("renders conditional BusinessCTA thresholds accurately", async () => {
    await act(async () => {
      root.render(
        <BusinessCTA monthlySavings={1250} monthlySavingsBeforeMeterline={1100} />
      );
    });
    expect(container.textContent).toContain("Schedule a Meterline architecture review");

    await act(async () => {
      root.render(
        <BusinessCTA monthlySavings={25} monthlySavingsBeforeMeterline={15} />
      );
    });
    expect(container.textContent).toContain("Current spend is already close to floor rates");

    await act(async () => {
      root.render(
        <BusinessCTA monthlySavings={250} monthlySavingsBeforeMeterline={200} />
      );
    });
    expect(container.textContent).toContain("Apply recommended model & caching updates");
  });

  it("preserves saved workloads with unsupported models, shows validation alert, and allows selecting a supported model", async () => {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify({
        version: WORKSPACE_SCHEMA_VERSION,
        updatedAt: "2026-12-16T12:00:00.000Z",
        draft: createDefaultWorkload(),
        workloads: [
          {
            ...createDefaultWorkload(),
            provider: "google-gemini",
            model: "gemini-1.0-pro",
          },
        ],
      })
    );

    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    // Must not silently replace gemini-1.0-pro
    expect(container.textContent).toContain("gemini-1.0-pro");
    expect(container.textContent).toContain("not supported in the verified pricing registry");
    expect(findButtonByText(container, "Calculate Savings").disabled).toBe(true);

    const cardModelSelect = container.querySelector(
      'select[aria-label="Select supported model for workload 1"]'
    ) as HTMLSelectElement;
    expect(cardModelSelect).not.toBeNull();

    await act(async () => {
      setNativeValue(cardModelSelect, "gemini-3.8-flash");
    });

    expect(container.textContent).toContain("gemini-3.8-flash");
    expect(container.textContent).not.toContain("not supported in the verified pricing registry");
    expect(findButtonByText(container, "Calculate Savings").disabled).toBe(false);
  });
});
