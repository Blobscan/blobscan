// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render: renderNode } = setupReducedMotionRoot();

const RANGE = {
  min: { label: "Min", value: 20 },
  max: { label: "Max", value: 60 },
};

async function render(
  props: Partial<Parameters<typeof MetricRangeBar>[0]> = {}
) {
  await renderNode(
    <MetricRangeBar
      value={50}
      valueLabel="Average"
      range={RANGE}
      total={100}
      unit="blobs"
      ariaLabel="Average"
      {...props}
    />
  );
}

function band() {
  return container.querySelector<HTMLElement>('[data-testid="range-band"]');
}

function label(name: string) {
  return [...container.querySelectorAll<HTMLElement>("button")].find((b) =>
    b.textContent?.startsWith(name)
  );
}

function dot() {
  return container.querySelector<HTMLElement>(
    '[role="group"] button[aria-label="Average"]'
  );
}

describe("MetricRangeBar", () => {
  describe("when the bar has a range", () => {
    it("should put the band from the lowest to the highest value", async () => {
      await render();

      expect(band()?.style.left).toBe("20%");
      expect(band()?.style.right).toBe("40%");
    });

    it("should put the dot at the value", async () => {
      await render();

      expect(dot()?.style.left).toBe("50%");
    });

    it("should label the ends with their short amounts", async () => {
      await render();

      expect(label("Min")?.textContent).toBe("Min 20");
      expect(label("Max")?.textContent).toBe("Max 60");
    });

    it("should show the full amount and the share of an end in its tooltip", async () => {
      await render();

      await act(async () => label("Max")?.focus());

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Max60 blobs (60%)"
      );
    });

    it("should put the labels on the outer sides of the band", async () => {
      await render({
        range: {
          min: { label: "Min", value: 40 },
          max: { label: "Max", value: 60 },
        },
      });

      expect(label("Min")?.className).toContain("-translate-x-full");
      expect(label("Max")?.className).not.toContain("-translate-x-full");
    });

    it("should show the ends of the scale under the bar", async () => {
      await render();

      expect(container.textContent).toContain("0100");
    });
  });

  describe("when an end is near an end of the scale", () => {
    it("should put its label on the inner side of the band", async () => {
      await render({
        range: {
          min: { label: "Min", value: 5 },
          max: { label: "Max", value: 95 },
        },
      });

      expect(label("Min")?.className).not.toContain("-translate-x-full");
      expect(label("Max")?.className).toContain("-translate-x-full");
    });
  });

  describe("when the bar has no range", () => {
    it("should show only the dot", async () => {
      await render({ range: undefined });

      expect(band()).toBeNull();
      expect(dot()).not.toBeNull();
      expect(container.textContent).not.toContain("Min");
    });
  });

  describe("when the bar has no total", () => {
    const PRICE_RANGE = {
      min: { label: "Min", value: 1000, detail: "on Jan 2, 2026" },
      max: { label: "Max", value: 5000, detail: "on Mar 14, 2026" },
    };

    function scaleAmount(name: string) {
      return container.querySelector<HTMLElement>(
        `button[aria-label="${name}"]`
      );
    }

    it("should put the lowest and the highest values at the ends of the bar", async () => {
      await render({ total: undefined, range: PRICE_RANGE, value: 2000 });

      expect(dot()?.style.left).toBe("25%");
    });

    it("should fill the bar up to the value", async () => {
      await render({ total: undefined, range: PRICE_RANGE, value: 2000 });

      expect(band()?.style.left).toBe("0%");
      expect(band()?.style.right).toBe("75%");
    });

    it("should show the short amounts of the ends under the bar", async () => {
      await render({
        total: undefined,
        range: PRICE_RANGE,
        value: 2000,
        type: "fiat",
      });

      expect(scaleAmount("Min")?.textContent).toBe("$1K");
      expect(scaleAmount("Max")?.textContent).toBe("$5K");
      expect(container.textContent).not.toContain("Max $5K");
    });

    it("should show the full amount and the date of an end in its tooltip", async () => {
      await render({
        total: undefined,
        range: PRICE_RANGE,
        value: 2000,
        type: "fiat",
      });

      await act(async () => scaleAmount("Max")?.focus());

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Max$5,000.00on Mar 14, 2026"
      );
    });
  });

  describe("when the lowest and the highest values are the same", () => {
    const FLAT_RANGE = {
      min: { label: "Min", value: 3000, detail: "on Jan 2, 2026" },
      max: { label: "Max", value: 3000, detail: "on Mar 14, 2026" },
    };

    it("should show one label for the two ends", async () => {
      await render({ range: FLAT_RANGE, total: 10_000, value: 3000 });

      expect(label("Min / Max")?.textContent).toBe("Min / Max 3K");
      expect(label("Max")).toBeUndefined();
    });

    describe("and the bar has no total", () => {
      it("should fill the bar and put the dot at its center", async () => {
        await render({ range: FLAT_RANGE, total: undefined, value: 3000 });

        expect(band()?.style.left).toBe("0%");
        expect(band()?.style.right).toBe("0%");
        expect(dot()?.style.left).toBe("50%");
      });

      it("should show one amount with the dates of the two ends in its tooltip", async () => {
        await render({
          range: FLAT_RANGE,
          total: undefined,
          value: 3000,
          type: "fiat",
        });

        const amount = container.querySelector<HTMLElement>(
          'button[aria-label="Min / Max"]'
        );

        await act(async () => amount?.focus());

        expect(amount?.textContent).toBe("$3K");
        expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
          "Min / Max$3,000.00Min on Jan 2, 2026Max on Mar 14, 2026"
        );
      });
    });
  });

  describe("when a value is out of the scale", () => {
    it("should keep it on the bar", async () => {
      await render({
        value: 150,
        range: {
          min: { label: "Min", value: -10 },
          max: { label: "Max", value: 120 },
        },
      });

      expect(dot()?.style.left).toBe("100%");
      expect(band()?.style.left).toBe("0%");
      expect(band()?.style.right).toBe("0%");
    });
  });
});
