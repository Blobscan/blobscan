// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";

import { Sparkline } from "~/components/Rankings/Sparkline";
import { renderInDocument } from "./helpers/render";

let unmount: (() => void) | undefined;

function renderSparkline(values: (number | null)[]) {
  const rendered = renderInDocument(
    <Sparkline values={values} label="Blobs in each period" />
  );

  unmount = rendered.unmount;

  const svg = rendered.container.querySelector("svg");

  return {
    svg,
    lines: [...rendered.container.querySelectorAll("polyline")].map((line) =>
      (line.getAttribute("points") ?? "")
        .split(" ")
        .map((point) => point.split(",").map(Number) as [number, number])
    ),
    dots: rendered.container.querySelectorAll("circle"),
  };
}

afterEach(() => {
  unmount?.();
  unmount = undefined;
});

describe("Sparkline", () => {
  describe("when the values are different", () => {
    it("should draw one line with a point for each value", () => {
      const { lines } = renderSparkline([1, 5, 3]);

      expect(lines).toHaveLength(1);
      expect(lines[0]).toHaveLength(3);
    });

    it("should put the largest value at the top and the smallest at the bottom", () => {
      const { lines } = renderSparkline([1, 5, 3]);
      const [first, second, third] = lines[0] ?? [];

      // The y axis of an SVG goes down.
      expect(second?.[1]).toBeLessThan(third?.[1] ?? 0);
      expect(third?.[1]).toBeLessThan(first?.[1] ?? 0);
    });

    it("should keep the line in the image", () => {
      const { lines } = renderSparkline([0, 1000, 20]);

      for (const [x, y] of lines[0] ?? []) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(72);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(20);
      }
    });
  });

  describe("when all the values are equal", () => {
    it("should draw a flat line", () => {
      const { lines } = renderSparkline([4, 4, 4]);
      const heights = new Set((lines[0] ?? []).map(([, y]) => y));

      expect(lines[0]).toHaveLength(3);
      expect(heights.size).toBe(1);
    });
  });

  describe("when a value is null", () => {
    it("should break the line at that value", () => {
      const { lines } = renderSparkline([1, 2, null, 4, 5]);

      expect(lines).toHaveLength(2);
      expect(lines.map((line) => line.length)).toEqual([2, 2]);
    });

    it("should show a dot for a value with no value next to it", () => {
      const { lines, dots } = renderSparkline([1, 2, null, 4]);

      expect(lines).toHaveLength(1);
      expect(dots).toHaveLength(1);
    });
  });

  describe("when all the values are null", () => {
    it("should draw no line", () => {
      const { lines, dots } = renderSparkline([null, null]);

      expect(lines).toHaveLength(0);
      expect(dots).toHaveLength(0);
    });
  });

  describe("when the sparkline renders", () => {
    it("should be an image with the given label", () => {
      const { svg } = renderSparkline([1, 2]);

      expect(svg?.getAttribute("role")).toBe("img");
      expect(svg?.getAttribute("aria-label")).toBe("Blobs in each period");
    });
  });
});
