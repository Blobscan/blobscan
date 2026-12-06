import { describe, expect, it } from "vitest";

import {
  addDerivedColumns,
  combineDatasets,
  getMetricColumns,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const TIMESTAMPS = [new Date("2026-12-01"), new Date("2026-12-02")];

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: TIMESTAMPS, ...columns },
  } as unknown as TimeseriesDataset;
}

function column(d: TimeseriesDataset, name: string) {
  return (d.source as unknown as Record<string, unknown[]>)[name];
}

describe("getMetricColumns", () => {
  describe("when the metric is a dataset metric", () => {
    it("should give the metric", () => {
      expect(getMetricColumns("totalBlobs")).toEqual(["totalBlobs"]);
    });
  });

  describe("when the metric is a derived metric", () => {
    it("should give its numerator and its denominator", () => {
      expect(getMetricColumns("blobBaseFeePerTx")).toEqual([
        "totalBlobBaseFee",
        "totalTransactions",
      ]);
    });
  });
});

describe("combineDatasets", () => {
  const datasets = [
    dataset("rollup-base", {
      totalBlobBaseFee: ["100", "300"],
      totalTransactions: [1, 3],
    }),
    dataset("category-other", {
      totalBlobBaseFee: ["200", null],
      totalTransactions: [1, null],
    }),
  ];

  describe("when it adds the datasets", () => {
    it("should add the values of each timestamp", () => {
      const combined = combineDatasets(datasets, [
        "totalBlobBaseFee",
        "totalTransactions",
      ]);

      expect(combined.id).toBe("combined");
      expect(combined.granularity).toBe("day");
      expect(column(combined, "totalBlobBaseFee")).toEqual([300, 300]);
      expect(column(combined, "totalTransactions")).toEqual([2, 3]);
    });
  });

  describe("when no dataset has a value at a timestamp", () => {
    it("should keep the value null", () => {
      const combined = combineDatasets(
        [
          dataset("rollup-base", { totalBlobs: [null, 1] }),
          dataset("category-other", { totalBlobs: [null, 2] }),
        ],
        ["totalBlobs"]
      );

      expect(column(combined, "totalBlobs")).toEqual([null, 3]);
    });
  });

  describe("when a derived metric uses the combined dataset", () => {
    it("should give the average of all the datasets", () => {
      const combined = addDerivedColumns(
        combineDatasets(datasets, ["totalBlobBaseFee", "totalTransactions"]),
        ["blobBaseFeePerTx"]
      );

      expect(column(combined, "blobBaseFeePerTx")).toEqual([150, 100]);
    });
  });
});
