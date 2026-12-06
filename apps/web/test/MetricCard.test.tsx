// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { MetricCard } from "~/components/Cards/MetricCard";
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

  describe("when the card has a footer but no value", () => {
    it("should show the footer", async () => {
      await render(
        <MetricCard name="Blob Usage Distribution" footer={<p>Bar</p>} />
      );

      expect(container.querySelector("p")?.textContent).toBe("Bar");
    });
  });
});
