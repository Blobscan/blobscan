import { describe, expect, it } from "vitest";

import {
  addDerivedColumns,
  combineDatasets,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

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

describe("addDerivedColumns with fee metrics", () => {
  const dataset = {
    id: "rollup-base",
    source: {
      timestamp: [new Date("2026-11-01"), new Date("2026-11-02")],
      totalTransactions: [2, 4],
      totalBlobBaseFee: ["100", "200"],
      totalExecutionBaseFee: ["30", null],
      totalPriorityFee: ["10", null],
    },
  } as unknown as TimeseriesDataset;

  describe("when a chart shows a sum of fees", () => {
    it("should add the parts of each period", () => {
      const { source } = addDerivedColumns(dataset, [
        "totalFee",
        "totalExecutionFee",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalFee?.[0]).toBe(140);
      expect(source.totalExecutionFee?.[0]).toBe(40);
    });

    it("should give null when a part is null", () => {
      const { source } = addDerivedColumns(dataset, [
        "totalFee",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalFee?.[1]).toBeNull();
    });
  });

  describe("when a chart shows an average of a sum of fees", () => {
    it("should divide the sum by the transactions", () => {
      const { source } = addDerivedColumns(dataset, [
        "totalFeePerTx",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalFeePerTx).toEqual([70, null]);
    });
  });
});

describe("addDerivedColumns with blob cost metrics", () => {
  const dataset = {
    id: "rollup-base",
    source: {
      timestamp: [new Date("2026-11-01"), new Date("2026-11-02")],
      totalBlobs: [2, 0],
      totalTransactions: [2, 0],
      totalBlobBaseFee: ["4096", null],
      totalBlobMaxFee: ["12288", null],
      totalBlobAsCalldataFee: ["10000", null],
      totalBlobSize: ["262144", "0"],
      totalBlobUsageSize: ["196608", "0"],
    },
  } as unknown as TimeseriesDataset;

  function columns(metrics: Parameters<typeof addDerivedColumns>[1]) {
    return addDerivedColumns(dataset, metrics).source as unknown as Record<
      string,
      unknown[]
    >;
  }

  describe("when a chart shows the cost of the blob data", () => {
    it("should give the blob fee of a blob", () => {
      expect(columns(["blobBaseFeePerBlob"]).blobBaseFeePerBlob).toEqual([
        2048,
        null,
      ]);
    });

    it("should give the blob fee of a KiB of the used blob space", () => {
      // 192 KiB of data.
      expect(columns(["blobBaseFeePerKib"]).blobBaseFeePerKib).toEqual([
        4096 / 192,
        null,
      ]);
    });
  });

  describe("when a chart shows the fees that blobs saved or wasted", () => {
    it("should give the calldata cost minus the blob fee", () => {
      expect(columns(["totalTxFeesSaved"]).totalTxFeesSaved).toEqual([
        5904,
        null,
      ]);
    });

    it("should give the blob fee of the unused blob space", () => {
      // A quarter of the blob space is unused.
      expect(columns(["totalWastedBlobFee"]).totalWastedBlobFee).toEqual([
        1024,
        null,
      ]);
    });
  });

  describe("when a chart shows the average wasted blob fee", () => {
    it("should divide the wasted blob fee by the transactions", () => {
      expect(columns(["wastedBlobFeePerTx"]).wastedBlobFeePerTx).toEqual([
        512,
        null,
      ]);
    });
  });

  describe("when a chart shows the savings ratio", () => {
    it("should divide the calldata cost by the blob fee", () => {
      expect(columns(["blobSavingsRatio"]).blobSavingsRatio).toEqual([
        10000 / 4096,
        null,
      ]);
    });
  });

  describe("when a chart shows the blob fee headroom", () => {
    it("should divide the maximum blob fee by the blob fee", () => {
      expect(columns(["blobFeeHeadroom"]).blobFeeHeadroom).toEqual([3, null]);
    });
  });
});

describe("combineDatasets", () => {
  function feeDataset(
    id: TimeseriesDataset["id"],
    columns: Record<string, (string | number | null)[]>
  ) {
    return {
      id,
      source: { timestamp: [new Date("2026-11-01")], ...columns },
    } as unknown as TimeseriesDataset;
  }

  describe("when a dataset has transactions but no execution fee", () => {
    it("should give null, not the sum of the other datasets", () => {
      const { source } = combineDatasets(
        [
          feeDataset("rollup-base", {
            totalTransactions: [2],
            totalExecutionBaseFee: ["30"],
            totalExecutionBaseFeeUsd: [3],
          }),
          feeDataset("rollup-arbitrum", {
            totalTransactions: [1],
            totalExecutionBaseFee: [null],
            totalExecutionBaseFeeUsd: [null],
          }),
        ],
        ["totalExecutionBaseFee", "totalExecutionBaseFeeUsd"]
      ) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalExecutionBaseFee).toEqual([null]);
      expect(source.totalExecutionBaseFeeUsd).toEqual([null]);
    });
  });

  describe("when a dataset has no transactions and no execution fee", () => {
    it("should add the execution fees of the other datasets", () => {
      const { source } = combineDatasets(
        [
          feeDataset("rollup-base", {
            totalTransactions: [2],
            totalExecutionBaseFee: ["30"],
          }),
          feeDataset("rollup-arbitrum", {
            totalTransactions: [0],
            totalExecutionBaseFee: [null],
          }),
        ],
        ["totalExecutionBaseFee"]
      ) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalExecutionBaseFee).toEqual([30]);
    });
  });

  describe("when a dataset has an execution fee but no USD price", () => {
    it("should add the USD fees of the other datasets", () => {
      const { source } = combineDatasets(
        [
          feeDataset("rollup-base", {
            totalTransactions: [2],
            totalExecutionBaseFee: ["30"],
            totalExecutionBaseFeeUsd: [3],
          }),
          feeDataset("rollup-arbitrum", {
            totalTransactions: [1],
            totalExecutionBaseFee: ["10"],
            totalExecutionBaseFeeUsd: [null],
          }),
        ],
        ["totalExecutionBaseFeeUsd"]
      ) as unknown as { source: Record<string, unknown[]> };

      expect(source.totalExecutionBaseFeeUsd).toEqual([3]);
    });
  });
});
