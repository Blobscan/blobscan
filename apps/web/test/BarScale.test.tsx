// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BarScale } from "~/components/Cards/BarScale";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render: renderNode } = setupReducedMotionRoot();

// happy-dom has no layout. The line is 200px wide, the value is 40px wide,
// and each end of the scale is 20px wide.
const LINE_WIDTH = 200;
const VALUE_WIDTH = 40;
const END_WIDTH = 20;

async function render(position?: number) {
  await renderNode(
    <BarScale
      total="100"
      value={
        position === undefined
          ? undefined
          : { position, content: <span>value</span> }
      }
    />
  );
}

function ends() {
  const line = container.querySelector(
    "[data-testid='bar-scale-value']"
  )?.parentElement;
  const [start, end] = [...(line?.querySelectorAll(":scope > span") ?? [])];

  return {
    start: start?.classList.contains("invisible"),
    end: end?.classList.contains("invisible"),
  };
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
    LINE_WIDTH
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.dataset.testid === "bar-scale-value"
        ? VALUE_WIDTH
        : END_WIDTH;
    }
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BarScale", () => {
  describe("when the line has no value", () => {
    it("should show 0 and the total", async () => {
      await render();

      expect(container.textContent).toBe("0100");
    });
  });

  describe("when the value is in the middle of the bar", () => {
    it("should show both ends of the scale", async () => {
      await render(0.5);

      expect(ends()).toEqual({ start: false, end: false });
    });

    it("should put the value under its place", async () => {
      await render(0.5);

      const value = container.querySelector<HTMLElement>(
        "[data-testid='bar-scale-value']"
      );

      expect(value?.style.left).toBe("50%");
      expect(value?.style.transform).toBe("translateX(-50%)");
    });
  });

  describe("when the value is near the start of the bar", () => {
    it("should hide 0", async () => {
      await render(0.1);

      expect(ends()).toEqual({ start: true, end: false });
    });
  });

  describe("when the value is near the end of the bar", () => {
    it("should hide the total", async () => {
      await render(0.95);

      expect(ends()).toEqual({ start: false, end: true });
    });
  });
});
