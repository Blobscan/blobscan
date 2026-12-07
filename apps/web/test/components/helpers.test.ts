import { describe, expect, it } from "vitest";

import { addComputedColumns } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

describe("addComputedColumns", () => {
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
      const { source } = addComputedColumns(dataset, [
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
      const { source } = addComputedColumns(dataset, [
        "blobSpaceUtilizationAtTarget",
      ]) as unknown as { source: Record<string, unknown[]> };

      expect(source.blobSpaceUtilizationAtTarget).toEqual([2 / 3, null]);
    });
  });
});
