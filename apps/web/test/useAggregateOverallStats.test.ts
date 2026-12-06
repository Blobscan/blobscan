import { describe, expect, it } from "vitest";

import { aggregateOverallStats } from "~/hooks/useAggregateOverallStats";
import type { OverallStats } from "~/types";

function row(
  dimension: OverallStats["dimension"],
  totalBlobs: number,
  totalBlocks?: number
): OverallStats {
  return {
    dimension,
    metrics: { totalBlobs, totalBlocks },
  } as unknown as OverallStats;
}

const STATS: OverallStats[] = [
  row({ type: "global" }, 100, 40),
  row({ type: "category", name: "other" }, 30),
  row({ type: "category", name: "rollup" }, 70),
  row({ type: "rollup", name: "base" }, 50),
  row({ type: "rollup", name: "arbitrum" }, 20),
];

describe("aggregateOverallStats", () => {
  describe("when no filter is set", () => {
    it("should give the global row", () => {
      expect(aggregateOverallStats({}, STATS)?.totalBlobs).toBe(100);
    });
  });

  describe("when rollups are selected", () => {
    it("should add the rows of the selected rollups", () => {
      expect(
        aggregateOverallStats({ rollups: ["base", "arbitrum"] }, STATS)
          ?.totalBlobs
      ).toBe(70);
    });
  });

  describe("when all the rollups are selected", () => {
    it("should add all the rollup rows", () => {
      expect(
        aggregateOverallStats({ rollups: ["all"] }, STATS)?.totalBlobs
      ).toBe(70);
    });
  });

  describe("when a category is selected", () => {
    it("should give the row of the category", () => {
      expect(
        aggregateOverallStats({ categories: ["other"] }, STATS)?.totalBlobs
      ).toBe(30);
    });

    it("should add the rows of a category and of the selected rollups", () => {
      expect(
        aggregateOverallStats(
          { categories: ["other"], rollups: ["base"] },
          STATS
        )?.totalBlobs
      ).toBe(80);
    });

    it("should not count the rollup rows twice with the rollup category", () => {
      expect(
        aggregateOverallStats(
          { categories: ["rollup"], rollups: ["base"] },
          STATS
        )?.totalBlobs
      ).toBe(70);
    });
  });

  describe("when a filter is set", () => {
    it("should keep the global value of the network-wide metrics", () => {
      expect(
        aggregateOverallStats({ rollups: ["base"] }, STATS)?.totalBlocks
      ).toBe(40);
    });
  });

  describe("when the stats are not loaded", () => {
    it("should give undefined", () => {
      expect(aggregateOverallStats({ rollups: ["base"] })).toBeUndefined();
    });
  });
});
