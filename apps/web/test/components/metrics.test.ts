import { describe, expect, it } from "vitest";

import {
  aggregateTimeFrame,
  getOverallMetrics,
} from "~/components/Tabs/StatsTabs/helpers/metrics";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { OverallStats } from "~/types";

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";

const USAGE_RANGES = {
  totalBlobsUsage0To25: [1, 1],
  totalBlobsUsage25To50: [1, 1],
  totalBlobsUsage50To75: [1, 1],
  totalBlobsUsage75To100: [1, 1],
};

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: [DAY_1, DAY_2], ...columns },
  } as unknown as TimeseriesDataset;
}

const GLOBAL = dataset("global", {
  totalBlocks: [10, 30],
  totalBlobGasPrice: ["100", "500"],
  totalBlobGasLimit: ["1000", "1400"],
  totalBlobGasTarget: ["500", "700"],
  maxBlobGasPrice: [7, 7],
  maxBlobGasPriceAt: ["2026-12-01T05:00:00.000Z", "2026-12-02T05:00:00.000Z"],
  minEthPrice: [3000, 2900],
  minEthPriceAt: [null, "2026-12-02T08:00:00.000Z"],
});

const BASE = dataset("rollup-base", {
  totalBlobs: [4, 4],
  totalTransactions: [2, 2],
  totalBlobGasUsed: ["300", "200"],
  totalBlobBaseFee: ["40", "40"],
  totalBlobUsageSize: ["800", "800"],
  ...USAGE_RANGES,
});

const ARBITRUM = dataset("rollup-arbitrum", {
  totalBlobs: [2, null],
  totalTransactions: [1, null],
  totalBlobGasUsed: ["100", null],
  totalBlobBaseFee: ["20", null],
  totalBlobUsageSize: ["400", null],
  totalBlobsUsage0To25: [1, null],
  totalBlobsUsage25To50: [1, null],
  totalBlobsUsage50To75: [0, null],
  totalBlobsUsage75To100: [0, null],
});

describe("aggregateTimeFrame", () => {
  describe("when a query has no data", () => {
    it("should give undefined", () => {
      expect(aggregateTimeFrame(undefined, GLOBAL)).toBeUndefined();
      expect(aggregateTimeFrame([BASE], undefined)).toBeUndefined();
    });
  });

  describe("when the selection has many datasets", () => {
    it("should add the values of all the periods of all the datasets", () => {
      const metrics = aggregateTimeFrame([BASE, ARBITRUM], GLOBAL);

      expect(metrics?.totalBlobs).toBe(10);
      expect(metrics?.totalBlobGasUsed).toBe(BigInt(600));
      expect(metrics?.totalBlobsUsage0To25).toBe(3);
    });

    it("should compute the averages from the totals", () => {
      const metrics = aggregateTimeFrame([BASE, ARBITRUM], GLOBAL);

      expect(metrics?.avgBlobBaseFee).toBe(20);
      expect(metrics?.avgBlobUsageSize).toBe(200);
    });
  });

  describe("when the global dataset has the network metrics", () => {
    it("should add the network totals", () => {
      expect(aggregateTimeFrame([BASE], GLOBAL)?.totalBlocks).toBe(40);
    });

    it("should compute the average blob gas price per block", () => {
      expect(aggregateTimeFrame([BASE], GLOBAL)?.avgBlobGasPrice).toBe(15);
    });

    it("should compute the utilization of the network blob space", () => {
      const metrics = aggregateTimeFrame([BASE], GLOBAL);

      expect(metrics?.blobSpaceUtilization).toBeCloseTo(500 / 2400);
      expect(metrics?.blobSpaceTargetUtilization).toBeCloseTo(500 / 1200);
    });
  });

  describe("when many periods have the max. value", () => {
    it("should give the date of the first period", () => {
      const metrics = aggregateTimeFrame([BASE], GLOBAL);

      expect(metrics?.maxBlobGasPrice).toBe(BigInt(7));
      expect(metrics?.maxBlobGasPriceAt).toEqual(
        new Date("2026-12-01T05:00:00.000Z")
      );
    });
  });

  describe("when the min. value is in a later period", () => {
    it("should give the value and the date of that period", () => {
      const metrics = aggregateTimeFrame([BASE], GLOBAL);

      expect(metrics?.minEthPrice).toBe(2900);
      expect(metrics?.minEthPriceAt).toEqual(
        new Date("2026-12-02T08:00:00.000Z")
      );
    });
  });

  describe("when a period has blobs but no usage ranges", () => {
    it("should not give the usage ranges", () => {
      const incomplete = dataset("rollup-base", {
        totalBlobs: [4, 4],
        ...USAGE_RANGES,
        totalBlobsUsage0To25: [1, null],
      });

      expect(
        aggregateTimeFrame([incomplete], GLOBAL)?.totalBlobsUsage0To25
      ).toBeUndefined();
    });
  });
});

describe("aggregateTimeFrame with execution fees", () => {
  describe("when all the periods have execution fee data", () => {
    it("should add the execution fees of all the datasets", () => {
      const metrics = aggregateTimeFrame(
        [
          dataset("rollup-base", {
            totalTransactions: [2, 2],
            totalExecutionBaseFee: ["30", "10"],
            totalPriorityFee: ["5", "5"],
            totalExecutionBaseFeeUsd: [3, 1],
          }),
          dataset("rollup-arbitrum", {
            totalTransactions: [1, 0],
            totalExecutionBaseFee: ["20", null],
            totalPriorityFee: ["1", null],
            totalExecutionBaseFeeUsd: [2, null],
          }),
        ],
        GLOBAL
      );

      expect(metrics?.totalExecutionBaseFee).toBe(BigInt(60));
      expect(metrics?.totalPriorityFee).toBe(BigInt(11));
      expect(metrics?.totalExecutionBaseFeeUsd).toBe(6);
    });
  });

  describe("when a period has transactions but no execution fee data", () => {
    it("should not give a partial sum", () => {
      const metrics = aggregateTimeFrame(
        [
          dataset("rollup-base", {
            totalTransactions: [2, 2],
            totalExecutionBaseFee: ["30", null],
            totalPriorityFee: ["5", null],
            totalExecutionBaseFeeUsd: [3, null],
          }),
        ],
        GLOBAL
      );

      expect(metrics?.totalExecutionBaseFee).toBeUndefined();
      expect(metrics?.totalPriorityFee).toBeUndefined();
      expect(metrics?.totalExecutionBaseFeeUsd).toBeUndefined();
    });
  });
});

describe("getOverallMetrics", () => {
  describe("when the stats have a global row", () => {
    it("should give the metrics of the global row", () => {
      const stats = [
        {
          dimension: { type: "rollup", name: "base" },
          metrics: { totalBlobs: 5 },
        },
        { dimension: { type: "global" }, metrics: { totalBlobs: 100 } },
      ] as unknown as OverallStats[];

      expect(getOverallMetrics(stats)?.totalBlobs).toBe(100);
    });
  });

  describe("when the stats are not loaded", () => {
    it("should give undefined", () => {
      expect(getOverallMetrics(undefined)).toBeUndefined();
    });
  });
});
