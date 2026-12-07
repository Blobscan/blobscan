// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import {
  formatSecondaryValue,
  MetricCard,
} from "~/components/Cards/MetricCard";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render } = setupReducedMotionRoot();

describe("MetricCard", () => {
  describe("when the second value has a label", () => {
    it("should show the label after the value", async () => {
      await render(
        <MetricCard
          name="Blob Space Utilization"
          metric={{
            primary: { value: 8.95, type: "percentage" },
            secondary: {
              value: 13.43,
              type: "percentage",
              label: "of target",
            },
          }}
        />
      );

      expect(container.textContent).toContain("(13.43% of target)");
    });
  });

  describe("when the second value is a percentage with many decimals", () => {
    it("should show at most two decimals", async () => {
      await render(
        <MetricCard
          name="Total Blob Usage Size"
          metric={{
            primary: { value: 1024, type: "bytes" },
            secondary: { value: 50.00086030869241, type: "percentage" },
          }}
        />
      );

      expect(container.textContent).toContain("(50%)");
    });
  });

  describe("when the card has a footer but no value", () => {
    it("should show the footer", async () => {
      await render(
        <MetricCard name="Blob Usage Distribution" footer={<p>Bar</p>} />
      );

      expect(container.querySelector("p")?.textContent).toBe("Bar");
    });
  });
});

describe("formatSecondaryValue", () => {
  describe("when the value is a percentage", () => {
    it("should round it to two decimals and drop trailing zeros", () => {
      expect(formatSecondaryValue({ value: 13.4349, type: "percentage" })).toBe(
        "13.43%"
      );
      expect(formatSecondaryValue({ value: 25, type: "percentage" })).toBe(
        "25%"
      );
    });
  });

  describe("when the value is not a percentage", () => {
    it("should show it with no unit", () => {
      expect(formatSecondaryValue({ value: 42 })).toBe("42");
    });
  });

  describe("when the value is not known", () => {
    it("should give an empty text", () => {
      expect(formatSecondaryValue({ value: null, type: "percentage" })).toBe(
        ""
      );
    });
  });
});
