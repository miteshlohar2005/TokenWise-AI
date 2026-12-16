import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OptimizerWorkspace } from "../../src/components/optimizer/OptimizerWorkspace";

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

describe("OptimizerWorkspace UI Interactions & Draft Persistence", () => {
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

  it("renders clean customer-facing copy without console errors or warnings", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    const text = container.textContent ?? "";
    expect(text).toContain("AI Cost Intelligence");
    expect(text).toContain("Usage overview");
    expect(text).toContain("Cost analysis coming soon");
    expect(text).toContain("No workloads added yet");
    expect(text).toContain("Ready — saves automatically");
    expect(text).not.toContain("Phase 1");
    expect(text).not.toContain("Phase 2");
    expect(text).not.toContain("Zod");

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();

    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  it("updates model options when provider changes and shows inline validation errors", async () => {
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    const providerSelect = container.querySelector("#provider") as HTMLSelectElement;
    const modelSelect = container.querySelector("#model") as HTMLSelectElement;

    await act(async () => {
      setNativeValue(providerSelect, "anthropic");
    });
    expect(modelSelect.value).toBe("claude-3-haiku-20240307");

    const requestsInput = container.querySelector("#monthlyRequests") as HTMLInputElement;
    await act(async () => {
      setNativeValue(requestsInput, "0");
      requestsInput.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    });

    await act(async () => {
      findButtonByText(container, "Add workload").click();
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
  });

  it("supports add, duplicate, persistence across reload, remove, and confirmed reset", async () => {
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    await act(async () => {
      findButtonByText(container, "Add workload").click();
    });

    expect(container.textContent).toContain("1 Workload");
    expect(container.textContent).toContain("Configured Workloads (1)");
    expect(container.textContent).toContain("Draft saved");

    const duplicateBtn = container.querySelector(
      'button[aria-label="Duplicate workload 1"]'
    ) as HTMLButtonElement;
    await act(async () => {
      duplicateBtn.click();
    });

    expect(container.textContent).toContain("2 Workloads");
    expect(container.textContent).toContain("Configured Workloads (2)");

    // Simulate page reload
    await act(async () => {
      root.unmount();
    });
    root = createRoot(container);
    await act(async () => {
      root.render(<OptimizerWorkspace />);
    });

    expect(container.textContent).toContain("2 Workloads");
    expect(container.textContent).toContain("Draft restored");

    const removeBtn = container.querySelector(
      'button[aria-label="Remove workload 1"]'
    ) as HTMLButtonElement;
    await act(async () => {
      removeBtn.click();
    });

    expect(container.textContent).toContain("1 Workload");

    await act(async () => {
      findButtonByText(container, "Reset workspace").click();
    });

    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();

    await act(async () => {
      findButtonByText(container, "Confirm reset").click();
    });

    expect(container.textContent).toContain("0 Workloads");
    expect(container.textContent).toContain("No workloads added yet");
    expect(container.textContent).toContain("Draft cleared");
  });
});
