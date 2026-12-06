import { describe, expect, it } from "vitest";

import {
  getUsagePositionOnDistribution,
  getUsageRangeIndex,
} from "~/components/TimeseriesCharts/blob-usage-ranges";

describe("getUsagePositionOnDistribution", () => {
  describe("when the ranges have the same number of blobs", () => {
    it("should place the usage at its own value", () => {
      expect(getUsagePositionOnDistribution([1, 1, 1, 1], 0.6)).toBeCloseTo(
        0.6
      );
    });
  });

  describe("when the ranges have different numbers of blobs", () => {
    it("should place the usage in the segment of its range", () => {
      // 31% is in the 25-50% range, at 24% of the range. That segment
      // starts at 55% and has 22% of the bar.
      expect(
        getUsagePositionOnDistribution([55, 22, 13, 10], 0.31)
      ).toBeCloseTo(0.55 + 0.24 * 0.22);
    });
  });

  describe("when the usage is full", () => {
    it("should place the usage at the right end", () => {
      expect(getUsagePositionOnDistribution([55, 22, 13, 10], 1)).toBeCloseTo(
        1
      );
    });
  });

  describe("when there are no blobs", () => {
    it("should give no position", () => {
      expect(getUsagePositionOnDistribution([0, 0, 0, 0], 0.5)).toBeUndefined();
    });
  });
});

describe("getUsageRangeIndex", () => {
  describe("when the usage is inside a range", () => {
    it("should give the index of that range", () => {
      expect(getUsageRangeIndex(0.31)).toBe(1);
    });
  });

  describe("when the usage is at a range limit", () => {
    it("should give the higher range", () => {
      expect(getUsageRangeIndex(0.5)).toBe(2);
    });
  });

  describe("when the blob is full", () => {
    it("should give the last range", () => {
      expect(getUsageRangeIndex(1)).toBe(3);
    });
  });
});
