// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import {
  formatAmount,
  MetricProgressBar,
} from "~/components/Cards/MetricProgressBar";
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

// The text of the line under the bar: the total.
function scale() {
  return container.querySelector('[role="group"]')?.nextElementSibling
    ?.textContent;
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

    it("should show only the short total under the bar, with no 0 and no unit", async () => {
      await render();

      expect(scale()).toBe("120M");
    });
  });

  describe("when the used amount is larger than the total", () => {
    it("should fill the bar and not go past its end", async () => {
      await render({ value: 600_000_000 });

      expect(button("Used")?.style.width).toBe("100%");
    });

    it("should show the real share in the used tooltip", async () => {
      await render({ value: 600_000_000 });

      await act(async () => button("Used")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toContain("600,000,000 blobs (500%)");
    });
  });

  describe("when the used amount is not a number", () => {
    it("should leave the bar empty", async () => {
      await render({ value: NaN });

      expect(button("Used")?.style.width).toBe("0%");
    });
  });

  describe("when the pointer is on the total", () => {
    it("should make only the unused segment grow and mark the total", async () => {
      await render();

      await act(async () => {
        amount("120M")?.dispatchEvent(
          new MouseEvent("mouseover", { bubbles: true })
        );
      });

      expect(isActive("Unused")).toBe(true);
      expect(isActive("Used")).toBe(false);
      expect(amount("120M")?.className).toContain("bg-neutral-100");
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

  describe("when a marker compares the used amount", () => {
    it("should show the share of the marker in the used tooltip", async () => {
      await render({
        markers: [{ label: "Target", value: 60_000_000, isUsedCompared: true }],
      });

      await act(async () => button("Used")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toContain("50% of target");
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

      await act(async () => amount("120M")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe("Total120,000,000 blobs");
    });
  });

  describe("when it has no markers", () => {
    it("should have no line of labels above the bar", async () => {
      await render();

      expect(
        container.querySelector('[role="group"]')?.previousElementSibling
      ).toBeNull();
    });
  });

  describe("when it has a marker", () => {
    it("should show the label of the marker with its short amount", async () => {
      await render({ markers: [{ label: "Target", value: 80_000_000 }] });

      expect(amount("Target 80M")).toBeDefined();
    });
  });

  describe("when the marker label has the focus", () => {
    it("should show the full marker amount and its share", async () => {
      await render({ markers: [{ label: "Target", value: 80_000_000 }] });

      await act(async () => amount("Target 80M")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe("Target80,000,000 blobs (66.7%)");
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

      expect(scale()).toBe("4 GiB");
      expect(container.textContent).not.toContain("blobs");
    });

    it("should show the amounts of the tooltips in the unit of the total, with its name", async () => {
      await render({
        type: "bytes",
        value: 512 * 1024 ** 2,
        total: 4 * 1024 ** 3,
        unit: undefined,
      });

      await act(async () => button("Used")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toContain("0.5 gibibytes (12.5%)");
    });
  });

  describe("when it has two markers", () => {
    it("should show the label of each marker with its short amount", async () => {
      await render({
        markers: [
          { label: "Min", value: 24_000_000 },
          { label: "Max", value: 36_000_000 },
        ],
      });

      expect(container.textContent).toContain("Min 24M");
      expect(container.textContent).toContain("Max 36M");
    });
  });
});

describe("formatAmount", () => {
  describe("when the amount is wei", () => {
    it("should show the short amount in its best unit", () => {
      expect(formatAmount(12_500_000_000, "ethereum", "short")).toBe(
        "12.5 Gwei"
      );
    });

    it("should show a short amount of one million wei or more in Gwei", () => {
      expect(formatAmount(34_007_000, "ethereum", "short")).toBe("0.034 Gwei");
      expect(formatAmount(1_000_000, "ethereum", "short")).toBe("0.001 Gwei");
    });

    it("should show a short amount below one million wei in wei", () => {
      expect(formatAmount(999_999, "ethereum", "short")).toBe("999.999K wei");
    });

    it("should show a short amount of one million Gwei or more in ether", () => {
      expect(formatAmount(2_500_000_000_000_000, "ethereum", "short")).toBe(
        "0.0025 Ether"
      );
    });

    it("should show the full amount with all its digits", () => {
      expect(formatAmount(12_345_678_901, "ethereum", "full")).toBe(
        "12.345678901 Gwei"
      );
    });
  });

  describe("when the amount is USD", () => {
    it("should show the short amount in compact notation", () => {
      expect(formatAmount(4812.34, "fiat", "short")).toBe("$4.81K");
    });

    it("should show the full amount with two decimals", () => {
      expect(formatAmount(4812.345, "fiat", "full")).toBe("$4,812.35");
    });
  });
});
