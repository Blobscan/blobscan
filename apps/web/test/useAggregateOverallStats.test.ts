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

    it("should keep the global dates of the max. and min. values", () => {
      const maxBlobGasPriceAt = new Date("2026-03-14T22:30:00Z");
      const stats = STATS.map((s) =>
        s.dimension.type === "global"
          ? { ...s, metrics: { ...s.metrics, maxBlobGasPriceAt } }
          : s
      );

      expect(
        aggregateOverallStats({ rollups: ["base"] }, stats)?.maxBlobGasPriceAt
      ).toEqual(maxBlobGasPriceAt);
    });
  });

  describe("when the stats are not loaded", () => {
    it("should give undefined", () => {
      expect(aggregateOverallStats({ rollups: ["base"] })).toBeUndefined();
    });
  });
});

describe("aggregateOverallStats with blob space metrics", () => {
  function createOverallStats(
    dimension: OverallStats["dimension"],
    metrics: Record<string, unknown>
  ) {
    return { dimension, metrics } as unknown as OverallStats;
  }

  const BLOB_SPACE_STATS = [
    createOverallStats(
      { type: "global" },
      {
        totalBlobGasUsed: BigInt(600),
        totalBlobGasLimit: BigInt(1000),
        totalBlobGasTarget: BigInt(500),
        blobSpaceUtilization: 0.6,
        blobSpaceTargetUtilization: 1.2,
        totalBlobs: 10,
        totalBlobsUsage0To25: 2,
        totalBlobsUsage75To100: 8,
      }
    ),
    createOverallStats(
      { type: "rollup", name: "base" },
      {
        totalBlobGasUsed: BigInt(200),
        totalBlobs: 4,
        totalBlobsUsage0To25: 1,
        totalBlobsUsage25To50: 0,
        totalBlobsUsage50To75: 0,
        totalBlobsUsage75To100: 3,
      }
    ),
    createOverallStats(
      { type: "rollup", name: "optimism" },
      {
        totalBlobGasUsed: BigInt(100),
        totalBlobs: 2,
        totalBlobsUsage0To25: 0,
        totalBlobsUsage25To50: 0,
        totalBlobsUsage50To75: 0,
        totalBlobsUsage75To100: 2,
      }
    ),
  ];

  describe("when no filter is set", () => {
    it("should give the blob space utilization of the global row", () => {
      const result = aggregateOverallStats({}, BLOB_SPACE_STATS);

      expect(result?.blobSpaceUtilization).toBe(0.6);
      expect(result?.blobSpaceTargetUtilization).toBe(1.2);
    });
  });

  describe("when rollups are selected", () => {
    it("should give the part of the blob space that the rollups used", () => {
      const result = aggregateOverallStats(
        { rollups: ["base", "optimism"] },
        BLOB_SPACE_STATS
      );

      expect(result?.totalBlobGasLimit).toBe(BigInt(1000));
      expect(result?.blobSpaceUtilization).toBe(0.3);
      expect(result?.blobSpaceTargetUtilization).toBe(0.6);
    });

    it("should add up the blob usage size ranges of the rollups", () => {
      const result = aggregateOverallStats(
        { rollups: ["base", "optimism"] },
        BLOB_SPACE_STATS
      );

      expect(result?.totalBlobsUsage0To25).toBe(1);
      expect(result?.totalBlobsUsage75To100).toBe(5);
    });
  });

  describe("when a selected rollup has blobs but no range counts", () => {
    it("should give no blob usage size ranges", () => {
      const result = aggregateOverallStats({ rollups: ["base", "arbitrum"] }, [
        ...BLOB_SPACE_STATS,
        createOverallStats(
          { type: "rollup", name: "arbitrum" },
          { totalBlobGasUsed: BigInt(50), totalBlobs: 3 }
        ),
      ]);

      expect(result?.totalBlobs).toBe(7);
      expect(result?.totalBlobsUsage0To25).toBeUndefined();
      expect(result?.totalBlobsUsage75To100).toBeUndefined();
    });
  });
});
