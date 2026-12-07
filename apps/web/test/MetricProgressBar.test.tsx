// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import { MetricProgressBar } from "~/components/Cards/MetricProgressBar";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render: renderNode } = setupReducedMotionRoot();

async function render(
  props: Partial<Parameters<typeof MetricProgressBar>[0]> = {}
) {
  await renderNode(
    <MetricProgressBar
      value={30_000_000}
      total={120_000_000}
      unit="blobs"
      ariaLabel="Blob space"
      {...props}
    />
  );
}

function button(label: string) {
  return container.querySelector<HTMLElement>(
    `[role="group"] button[aria-label="${label}"]`
  );
}

// The text of the line under the bar: 0, the total, then the amount used.
function scale() {
  return container.querySelector("[data-testid='bar-scale-value']")
    ?.parentElement?.textContent;
}

function scaleValue() {
  return container.querySelector<HTMLElement>(
    "[data-testid='bar-scale-value']"
  );
}

function amount(text: string) {
  return [...container.querySelectorAll<HTMLElement>("button")].find(
    (b) => !b.hasAttribute("aria-label") && b.textContent === text
  );
}

function isActive(label: string) {
  return (
    button(label)
      ?.querySelector("[data-active]")
      ?.getAttribute("data-active") === "true"
  );
}

describe("MetricProgressBar", () => {
  describe("when a part of the total is used", () => {
    it("should fill the bar up to that part", async () => {
      await render();

      expect(button("Used")?.style.width).toBe("25%");
    });

    it("should show the short amount used out of the total", async () => {
      await render();

      expect(scale()).toBe("0120M blobs30M");
    });

    it("should put the amount used under the end of the used part", async () => {
      await render();

      expect(scaleValue()?.style.left).toBe("25%");
      expect(scaleValue()?.textContent).toBe("30M");
    });
  });

  describe("when the pointer is on the used amount", () => {
    it("should make only the used segment grow and mark the amount", async () => {
      await render();

      await act(async () => {
        amount("30M")?.dispatchEvent(
          new MouseEvent("mouseover", { bubbles: true })
        );
      });

      expect(isActive("Used")).toBe(true);
      expect(isActive("Unused")).toBe(false);
      expect(amount("30M")?.className).toContain("bg-neutral-100");
    });
  });

  describe("when the pointer is on the total", () => {
    it("should make only the unused segment grow and mark the total", async () => {
      await render();

      await act(async () => {
        amount("120M blobs")?.dispatchEvent(
          new MouseEvent("mouseover", { bubbles: true })
        );
      });

      expect(isActive("Unused")).toBe(true);
      expect(isActive("Used")).toBe(false);
      expect(amount("120M blobs")?.className).toContain("bg-neutral-100");
      expect(amount("30M")?.className).not.toContain("bg-neutral-100");
    });
  });

  describe("when the used segment has the focus", () => {
    it("should show the full amount used and its share", async () => {
      await render();

      await act(async () => button("Used")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toContain("Used");
      expect(tooltip?.textContent).toContain("30,000,000 blobs (25%)");
    });
  });

  describe("when the unused segment has the focus", () => {
    it("should show the full amount unused and its share", async () => {
      await render();

      await act(async () => button("Unused")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toContain("Unused");
      expect(tooltip?.textContent).toContain("90,000,000 blobs (75%)");
    });
  });

  describe("when the total has the focus", () => {
    it("should show only the full total", async () => {
      await render({ markers: [{ label: "Target", value: 80_000_000 }] });

      await act(async () => amount("120M blobs")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe("Total120,000,000 blobs");
    });
  });

  describe("when it has a marker", () => {
    it("should show the label of the marker with its share of the total", async () => {
      await render({ markers: [{ label: "Target", value: 80_000_000 }] });

      expect(amount("Target 66.7%")).toBeDefined();
    });
  });

  describe("when the marker label has the focus", () => {
    it("should show only the full marker amount", async () => {
      await render({ markers: [{ label: "Target", value: 80_000_000 }] });

      await act(async () => amount("Target 66.7%")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe("Target80,000,000 blobs");
    });
  });

  describe("when the amounts are bytes", () => {
    it("should show each amount in its byte unit, with no count unit", async () => {
      await render({
        type: "bytes",
        value: 1024 ** 3,
        total: 4 * 1024 ** 3,
        unit: undefined,
      });

      expect(scale()).toBe("04 GiB1 GiB");
      expect(container.textContent).not.toContain("blobs");
    });
  });

  describe("when it has two markers", () => {
    it("should show the label of each marker with its share", async () => {
      await render({
        markers: [
          { label: "Min", value: 24_000_000 },
          { label: "Max", value: 36_000_000 },
        ],
      });

      expect(container.textContent).toContain("Min 20%");
      expect(container.textContent).toContain("Max 30%");
    });
  });
});
