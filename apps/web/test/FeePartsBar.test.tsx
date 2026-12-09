// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { FeePartsBar } from "~/components/Rankings/FeePartsBar";
import type { RankingMetrics } from "~/components/Rankings/helpers";
import { ETHER, rankingMetrics } from "./helpers/ranking-fixtures";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

const { container, render } = setupReducedMotionRoot();

async function renderBar(metrics: Partial<RankingMetrics>) {
  await render(<FeePartsBar metrics={rankingMetrics(metrics)} />);

  const segments = [
    ...container.querySelectorAll<HTMLElement>(
      '[aria-label="Fee parts"] > [aria-label]'
    ),
  ];

  return {
    labels: segments.map((segment) => segment.getAttribute("aria-label")),
    widths: segments.map((segment) => segment.style.width),
  };
}

describe("FeePartsBar", () => {
  describe("when the entity has a total fee", () => {
    it("should show the fee parts in the order of the fee card of the Stats page", async () => {
      const { labels } = await renderBar({
        totalBlobBaseFee: ETHER,
        totalExecutionBaseFee: 2n * ETHER,
        totalPriorityFee: ETHER,
        totalFee: 4n * ETHER,
      });

      expect(labels).toEqual(["Execution base", "Priority", "Blob"]);
    });

    it("should make each segment as long as its part of the total fee", async () => {
      const { widths } = await renderBar({
        totalBlobBaseFee: ETHER,
        totalExecutionBaseFee: 2n * ETHER,
        totalPriorityFee: ETHER,
        totalFee: 4n * ETHER,
      });

      expect(widths).toEqual(["50%", "25%", "25%"]);
    });
  });

  describe("when the total fee is not available", () => {
    it("should show no fee parts", async () => {
      const { labels } = await renderBar({
        totalBlobBaseFee: ETHER,
        totalExecutionBaseFee: null,
        totalPriorityFee: null,
        totalFee: null,
      });

      expect(labels).toEqual([]);
    });
  });
});
