import { describe, expect, it } from "vitest";

import {
  addSelectionUtilization,
  combineSelection,
} from "~/components/Tabs/StatsTabs/helpers/datasets";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";

function dataset(
  id: TimeseriesDataset["id"],
  timestamps: string[],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: timestamps, ...columns },
  } as unknown as TimeseriesDataset;
}

function column(d: TimeseriesDataset | undefined, name: string) {
  return (d?.source as unknown as Record<string, unknown[]>)[name];
}

describe("combineSelection", () => {
  describe("when the query has no data", () => {
    it("should give undefined", () => {
      expect(combineSelection(undefined)).toBeUndefined();
    });
  });

  describe("when the selection has many datasets", () => {
    it("should add their blob counts and blob gas used", () => {
      const combined = combineSelection([
        dataset("rollup-base", [DAY_1], {
          totalBlobs: [4],
          totalBlobsUsage0To25: [1],
          totalBlobGasUsed: ["200"],
        }),
        dataset("rollup-optimism", [DAY_1], {
          totalBlobs: [2],
          totalBlobsUsage0To25: [2],
          totalBlobGasUsed: ["100"],
        }),
      ]);

      expect(column(combined, "totalBlobs")).toEqual([6]);
      expect(column(combined, "totalBlobsUsage0To25")).toEqual([3]);
      expect(column(combined, "totalBlobGasUsed")).toEqual([300]);
    });
  });
});

describe("addSelectionUtilization", () => {
  const global = dataset("global", [DAY_1, DAY_2], {
    totalBlobGasLimit: ["1000", "2000"],
    totalBlobGasTarget: ["500", "1000"],
  });

  describe("when the global dataset has the capacity of each period", () => {
    it("should divide the blob gas used by the limit of the network", () => {
      const selection = dataset("combined", [DAY_1, DAY_2], {
        totalBlobGasUsed: [300, 500],
      });

      const result = addSelectionUtilization(selection, global);

      expect(column(result, "blobSpaceUtilization")).toEqual([0.3, 0.25]);
      expect(column(result, "totalBlobGasLimit")).toEqual([1000, 2000]);
      expect(column(result, "totalBlobGasTarget")).toEqual([500, 1000]);
    });
  });

  describe("when the global dataset has other periods", () => {
    it("should match the periods by their timestamp", () => {
      const selection = dataset("combined", [DAY_2], {
        totalBlobGasUsed: [500],
      });

      const result = addSelectionUtilization(selection, global);

      expect(column(result, "blobSpaceUtilization")).toEqual([0.25]);
    });
  });

  describe("when a period has no limit or no blob gas used", () => {
    it("should keep the utilization null", () => {
      const selection = dataset("combined", [DAY_1, "2026-12-03T00:00:00Z"], {
        totalBlobGasUsed: [null, 100],
      });

      const result = addSelectionUtilization(selection, global);

      expect(column(result, "blobSpaceUtilization")).toEqual([null, null]);
    });
  });
});
