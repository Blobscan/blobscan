// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { MetricDistribution } from "~/components/Cards/MetricDistribution";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const COLOR = { light: "#000000", dark: "#FFFFFF" };

const PARTS = [
  { label: "0-25%", value: 5_500_000, color: COLOR },
  { label: "25-50%", value: 2_200_000, color: COLOR },
  { label: "50-75%", value: 1_300_000, color: COLOR },
  { label: "75-100%", value: 1_000_000, color: COLOR },
];

const { container, render: renderNode } = setupReducedMotionRoot();

async function render(
  props: Partial<Parameters<typeof MetricDistribution>[0]>
) {
  await renderNode(
    <MetricDistribution
      parts={PARTS}
      unit="blobs"
      ariaLabel="Blobs in each usage size range"
      {...props}
    />
  );
}

function segment(label: string) {
  return container.querySelector<HTMLElement>(
    `[role="group"] button[aria-label="${label}"]`
  );
}

function legendItem(label: string) {
  return [...container.querySelectorAll<HTMLElement>("button")].find(
    (button) =>
      !button.hasAttribute("aria-label") &&
      button.textContent?.startsWith(label)
  );
}

describe("MetricDistribution", () => {
  describe("when it shows the parts", () => {
    it("should give each segment its share of the sum", async () => {
      await render({});

      expect(parseFloat(segment("0-25%")?.style.width ?? "")).toBeCloseTo(55);
      expect(parseFloat(segment("75-100%")?.style.width ?? "")).toBeCloseTo(10);
    });

    it("should show only the name and the share of each part", async () => {
      await render({});

      expect(legendItem("0-25%")?.textContent).toBe("0-25%55%");
      expect(legendItem("50-75%")?.textContent).toBe("50-75%13%");
    });
  });

  describe("when the sum is 0", () => {
    it("should show no segments", async () => {
      await render({
        parts: PARTS.map((part) => ({ ...part, value: 0 })),
      });

      expect(segment("0-25%")).toBeNull();
    });
  });

  describe("when the pointer is on a legend item", () => {
    it("should make the segment of that part grow", async () => {
      await render({});

      await act(async () => {
        legendItem("25-50%")?.dispatchEvent(
          new MouseEvent("mouseover", { bubbles: true })
        );
      });

      const grownSegment = segment("25-50%")?.querySelector("[data-active]");
      const otherSegment = segment("0-25%")?.querySelector("[data-active]");

      expect(grownSegment?.getAttribute("data-active")).toBe("true");
      expect(otherSegment?.getAttribute("data-active")).toBe("false");
    });
  });

  describe("when a segment has the focus", () => {
    it("should show only the full value of its part", async () => {
      await render({});

      await act(async () => segment("50-75%")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe("50-75%1,300,000 blobs");
    });
  });

  describe("when the parts have a legend value", () => {
    const VALUED_PARTS = PARTS.map((part) => ({
      ...part,
      legendValue: `${part.value / 1_000_000}M`,
      tooltipValue: `${part.value} units`,
      secondaryValue: "$5",
    }));

    it("should show the value of each part in place of its share", async () => {
      await render({ parts: VALUED_PARTS });

      expect(legendItem("0-25%")?.textContent).toBe("0-25%5.5M");
    });

    it("should show the full value, the other value and the share in the tooltip", async () => {
      await render({ parts: VALUED_PARTS });

      await act(async () => segment("50-75%")?.focus());

      const tooltip = document.querySelector('[role="tooltip"]');

      expect(tooltip?.textContent).toBe(
        "50-75%1300000 units$513% of the total"
      );
    });
  });

  describe("when the legend is hidden", () => {
    it("should show the segments and no legend item", async () => {
      await render({ hideLegend: true });

      expect(segment("0-25%")).not.toBeNull();
      expect(legendItem("0-25%")).toBeUndefined();
    });
  });

  describe("when the legend is one row", () => {
    function rect(left: number, width: number) {
      return { left, right: left + width, width } as DOMRect;
    }

    /** Gives a legend 200 px wide with items of 100 px. */
    function setLegendLayout() {
      const legend = legendItem("0-25%")?.parentElement
        ?.parentElement as HTMLElement;
      const scrollTo = vi.fn();

      legend.getBoundingClientRect = () => rect(0, 200);
      legend.scrollTo = scrollTo;
      PARTS.forEach(({ label }, i) => {
        const item = legendItem(label) as HTMLElement;

        item.getBoundingClientRect = () => rect(i * 100, 100);
      });

      return scrollTo;
    }

    it("should move the legend to the item of the segment below the pointer", async () => {
      await render({ legendLayout: "row" });
      const scrollTo = setLegendLayout();

      await act(async () => segment("75-100%")?.focus());

      expect(scrollTo).toHaveBeenCalledWith(
        expect.objectContaining({ left: 250 })
      );
    });

    it("should not move the legend when the item already shows", async () => {
      await render({ legendLayout: "row" });
      const scrollTo = setLegendLayout();

      await act(async () => segment("25-50%")?.focus());

      expect(scrollTo).not.toHaveBeenCalled();
    });

    it("should not move the legend when the pointer is on a legend item", async () => {
      await render({ legendLayout: "row" });
      const scrollTo = setLegendLayout();

      await act(async () => legendItem("75-100%")?.focus());

      expect(scrollTo).not.toHaveBeenCalled();
    });
  });

  describe("when the bar has a total", () => {
    it("should give each segment its share of the total", async () => {
      await render({
        parts: [{ label: "Share", value: 0.25, color: COLOR }],
        total: 1,
      });

      expect(parseFloat(segment("Share")?.style.width ?? "")).toBeCloseTo(25);
    });
  });
});
