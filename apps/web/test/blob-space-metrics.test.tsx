// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { describe, expect, it, vi } from "vitest";

import { addDerivedColumns } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { AggregatedMetrics } from "~/hooks/useAggregateOverallStats";
import { useAggregateOverallStats } from "~/hooks/useAggregateOverallStats";
import type { OverallStats, Rollup } from "~/types";

describe("addDerivedColumns", () => {
  const dataset = {
    id: "global",
    source: {
      timestamp: [new Date("2026-11-01"), new Date("2026-11-02")],
      totalBlobs: [10, 0],
      totalBlobsUsage0To25: [1, 0],
      totalBlobsUsage25To50: [2, 0],
      totalBlobsUsage50To75: [1, 0],
      totalBlobsUsage75To100: [6, 0],
      totalBlobGasLimit: ["2752512", null],
      totalBlobGasTarget: ["1835008", null],
    },
  } as unknown as TimeseriesDataset;

  describe("when a chart shows the blob usage size distribution", () => {
    it("should give the share of the blobs of each range", () => {
      const { source } = addDerivedColumns(dataset, [
        "blobsUsage0To25Share",
        "blobsUsage25To50Share",
        "blobsUsage50To75Share",
        "blobsUsage75To100Share",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.blobsUsage0To25Share).toEqual([0.1, null]);
      expect(source.blobsUsage25To50Share).toEqual([0.2, null]);
      expect(source.blobsUsage50To75Share).toEqual([0.1, null]);
      expect(source.blobsUsage75To100Share).toEqual([0.6, null]);
    });
  });

  describe("when a chart shows the blob space target", () => {
    it("should give the target as a part of the limit", () => {
      const { source } = addDerivedColumns(dataset, [
        "blobSpaceUtilizationAtTarget",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.blobSpaceUtilizationAtTarget).toEqual([2 / 3, null]);
    });
  });
});

function createOverallStats(
  dimension: OverallStats["dimension"],
  metrics: Record<string, unknown>
) {
  return {
    dimension,
    metrics,
    updatedAt: new Date(),
  } as unknown as OverallStats;
}

const OVERALL_STATS = [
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

function aggregate(
  selectedRollups: Rollup[],
  overallStats: OverallStats[] = OVERALL_STATS
) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  let result: AggregatedMetrics | undefined;
  const Probe = () => {
    result = useAggregateOverallStats(selectedRollups, overallStats);
    return null;
  };
  const root = createRoot(document.createElement("div"));

  act(() => {
    root.render(<Probe />);
  });
  act(() => {
    root.unmount();
  });

  return result;
}

describe("useAggregateOverallStats", () => {
  describe("when no rollup is selected", () => {
    it("should give the blob space utilization of the global row", () => {
      const result = aggregate([]);

      expect(result?.blobSpaceUtilization).toBe(0.6);
      expect(result?.blobSpaceTargetUtilization).toBe(1.2);
    });
  });

  describe("when rollups are selected", () => {
    it("should give the part of the blob space that the rollups used", () => {
      const result = aggregate(["base", "optimism"] as Rollup[]);

      expect(result?.totalBlobGasLimit).toBe(BigInt(1000));
      expect(result?.blobSpaceUtilization).toBe(0.3);
      expect(result?.blobSpaceTargetUtilization).toBe(0.6);
    });

    it("should add up the blob usage size ranges of the rollups", () => {
      const result = aggregate(["base", "optimism"] as Rollup[]);

      expect(result?.totalBlobsUsage0To25).toBe(1);
      expect(result?.totalBlobsUsage75To100).toBe(5);
    });
  });

  describe("when a selected rollup has blobs but no range counts", () => {
    it("should give no blob usage size ranges", () => {
      const result = aggregate(["base", "arbitrum"] as Rollup[], [
        ...OVERALL_STATS,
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
