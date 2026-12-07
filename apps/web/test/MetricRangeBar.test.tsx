// @vitest-environment happy-dom
import { act } from "react-dom/test-utils";
import { describe, expect, it } from "vitest";

import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render: renderNode } = setupReducedMotionRoot();

const RANGE = {
  min: { label: "Min", value: 1000, detail: "on Jan 2, 2026" },
  max: { label: "Max", value: 5000, detail: "on Mar 14, 2026" },
};

async function render(
  props: Partial<Parameters<typeof MetricRangeBar>[0]> = {}
) {
  await renderNode(
    <MetricRangeBar
      value={2000}
      valueLabel="Average"
      range={RANGE}
      type="fiat"
      ariaLabel="Price range"
      {...props}
    />
  );
}

function fill() {
  return container.querySelector<HTMLElement>('[data-testid="range-fill"]');
}

function dot() {
  return container.querySelector<HTMLElement>(
    '[role="group"] button[aria-label="Average"]'
  );
}

function scaleAmount(name: string) {
  return container.querySelector<HTMLElement>(`button[aria-label="${name}"]`);
}

function tooltip() {
  return document.querySelector('[role="tooltip"]')?.textContent;
}

describe("MetricRangeBar", () => {
  describe("when the value is between the lowest and the highest values", () => {
    it("should put the dot at the value", async () => {
      await render();

      expect(dot()?.style.left).toBe("25%");
    });

    it("should fill the bar up to the value", async () => {
      await render();

      expect(fill()?.style.width).toBe("25%");
    });

    it("should show the short amounts of the ends under the bar", async () => {
      await render();

      expect(scaleAmount("Min")?.textContent).toBe("$1K");
      expect(scaleAmount("Max")?.textContent).toBe("$5K");
    });

    it("should show the full amount and the date of an end in its tooltip", async () => {
      await render();

      await act(async () => scaleAmount("Max")?.focus());

      expect(tooltip()).toBe("Max$5,000.00on Mar 14, 2026");
    });

    it("should show the full amount of the value in its tooltip", async () => {
      await render();

      await act(async () => dot()?.focus());

      expect(tooltip()).toBe("Average$2,000.00");
    });
  });

  describe("when the value is out of the range", () => {
    it("should keep the dot on the bar", async () => {
      await render({ value: 9000 });

      expect(dot()?.style.left).toBe("100%");
    });
  });

  describe("when the lowest and the highest values are the same", () => {
    it("should not show the bar", async () => {
      await render({
        value: 3000,
        range: {
          min: { ...RANGE.min, value: 3000 },
          max: { ...RANGE.max, value: 3000 },
        },
      });

      expect(container.innerHTML).toBe("");
    });
  });
});
