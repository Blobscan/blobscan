import { describe, expect, it } from "vitest";

import {
  getFeeTotals,
  getAverageExtremes,
} from "~/components/Tabs/StatsTabs/helpers/fees";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const METRICS: AggregatedMetrics = {
  totalTransactions: 4,
  totalUsdPricedTransactions: 2,
  totalBlobBaseFee: BigInt(100),
  totalExecutionBaseFee: BigInt(60),
  totalPriorityFee: BigInt(20),
  totalBlobAsCalldataFee: BigInt(250),
  totalBlobBaseFeeUsd: 10,
  totalExecutionBaseFeeUsd: 6,
  totalPriorityFeeUsd: 2,
  totalBlobAsCalldataFeeUsd: 25,
  totalBlobSize: BigInt(1000),
  totalBlobUsageSize: BigInt(750),
};

describe("getFeeTotals", () => {
  describe("when the metrics load", () => {
    it("should give undefined values", () => {
      const totals = getFeeTotals(undefined);

      expect(totals.total).toEqual({ eth: undefined, usd: undefined });
      expect(totals.parts.blob).toBeUndefined();
    });
  });

  describe("when the metrics have all the fees", () => {
    it("should give the total fee, in ether and in USD", () => {
      expect(getFeeTotals(METRICS).total).toEqual({
        eth: BigInt(180),
        usd: 18,
      });
    });

    it("should give the burned fees: the blob fee and the base fee", () => {
      expect(getFeeTotals(METRICS).burned).toEqual({
        eth: BigInt(160),
        usd: 16,
      });
    });

    it("should give the average fee per transaction", () => {
      // The USD average divides by the transactions with a USD price.
      expect(getFeeTotals(METRICS).avgPerTx).toEqual({
        eth: 45,
        usd: 9,
      });
    });

    it("should give the calldata savings", () => {
      expect(getFeeTotals(METRICS).calldataSavings).toEqual({
        eth: BigInt(150),
        usd: 15,
      });
    });
  });

  describe("when the blobs have unused space", () => {
    it("should give the blob fees of the unused space", () => {
      // A quarter of the blob space is unused.
      expect(getFeeTotals(METRICS).wastedBlobFees).toEqual({
        eth: BigInt(25),
        usd: 2.5,
      });
    });
  });

  describe("when the blob usage size is not known", () => {
    it("should give null for the wasted blob fees", () => {
      expect(
        getFeeTotals({ ...METRICS, totalBlobUsageSize: undefined })
          .wastedBlobFees
      ).toEqual({ eth: null, usd: null });
    });
  });

  describe("when the execution fees are not known", () => {
    it("should give null for the total fee, not the blob fee", () => {
      const totals = getFeeTotals({
        ...METRICS,
        totalExecutionBaseFee: undefined,
        totalPriorityFee: undefined,
        totalExecutionBaseFeeUsd: undefined,
        totalPriorityFeeUsd: undefined,
      });

      expect(totals.total).toEqual({ eth: null, usd: null });
      expect(totals.avgPerTx).toEqual({ eth: null, usd: null });
      expect(totals.parts.blob).toBe(BigInt(100));
    });
  });

  describe("when no transaction has a USD price", () => {
    it("should give the fees in ether and null in USD", () => {
      const totals = getFeeTotals({
        ...METRICS,
        totalBlobBaseFeeUsd: undefined,
        totalExecutionBaseFeeUsd: undefined,
        totalPriorityFeeUsd: undefined,
      });

      expect(totals.total).toEqual({ eth: BigInt(180), usd: null });
    });
  });
});

describe("getAverageExtremes", () => {
  const selection = {
    id: "combined",
    granularity: "day",
    source: {
      timestamp: [
        new Date("2026-12-01T00:00:00Z"),
        new Date("2026-12-02T00:00:00Z"),
        new Date("2026-12-03T00:00:00Z"),
      ],
      totalMaxBlobGasFee: ["40", "90", "0"],
      totalTransactions: [2, 3, 0],
    },
  } as unknown as TimeseriesDataset;

  describe("when the selection has periods with transactions", () => {
    it("should give the lowest and the highest averages of one period", () => {
      const extremes = getAverageExtremes(selection, "maxBlobGasFeePerTx");

      expect(extremes?.min).toEqual({
        value: 20,
        at: new Date("2026-12-01T00:00:00Z"),
      });
      expect(extremes?.max).toEqual({
        value: 30,
        at: new Date("2026-12-02T00:00:00Z"),
      });
      expect(extremes?.granularity).toBe("day");
    });
  });

  describe("when there is no selection", () => {
    it("should give undefined", () => {
      expect(
        getAverageExtremes(undefined, "maxBlobGasFeePerTx")
      ).toBeUndefined();
    });
  });
});
