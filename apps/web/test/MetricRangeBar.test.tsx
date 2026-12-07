// @vitest-environment happy-dom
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

    it("should label the ends with their shares of the total", async () => {
      await render();

      expect(container.textContent).toContain("Min 20%");
      expect(container.textContent).toContain("Max 60%");
    });

    it("should show the short value out of the total", async () => {
      await render();

      expect(container.textContent).toContain("50/100blobs");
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
