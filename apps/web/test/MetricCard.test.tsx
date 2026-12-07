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

  // The value animates, so the tests read its placeholder. The placeholder
  // has the final format of the value, with 8 in place of each number.
  describe("when the value is a large number", () => {
    it("should show it in compact notation", async () => {
      await render(
        <MetricCard
          name="Total Blob Gas Used"
          metric={{ primary: { value: 2_500_000_000 } }}
        />
      );

      expect(container.textContent).toContain("8.8B");
    });

    it("should show the full value when the card asks for it", async () => {
      await render(
        <MetricCard
          name="Total Blob Gas Used"
          metric={{ primary: { value: 2_500_000_000 } }}
          isValueFull
        />
      );

      expect(container.textContent).toContain("8,888,888,888");
    });
  });

  describe("when the value has a unit", () => {
    it("should show the unit after the value", async () => {
      await render(
        <MetricCard
          name="Total Blob Size"
          metric={{ primary: { value: 2 * 1024 ** 3, type: "bytes" } }}
        />
      );

      // The placeholder "8", the animated value, then the unit.
      expect(container.textContent).toMatch(/GiB$/);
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

  describe("when the card has a bar", () => {
    it("should use less padding than a card without a bar", async () => {
      await render(<MetricCard name="Total Fees" footer={<p>Bar</p>} />);

      expect(container.firstElementChild?.className).toContain("p-4");
      expect(container.firstElementChild?.className).not.toContain("p-6");
    });
  });

  describe("when the card has no bar", () => {
    it("should use the default padding", async () => {
      await render(<MetricCard name="ETH Burned" />);

      expect(container.firstElementChild?.className).toContain("p-6");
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
