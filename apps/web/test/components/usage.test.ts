import { describe, expect, it } from "vitest";

import {
  formatPeriod,
  getPeriodName,
  getPeriodTotalUsageStats,
  getPeriodUsageExtremes,
} from "~/components/Tabs/StatsTabs/helpers/usage";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";
const DAY_3 = "2026-12-03T00:00:00.000Z";

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>,
  currentPeriod?: string
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    currentPeriod: currentPeriod
      ? { timestamp: new Date(currentPeriod) }
      : undefined,
    source: { timestamp: [DAY_1, DAY_2, DAY_3], ...columns },
  } as unknown as TimeseriesDataset;
}

describe("getPeriodUsageExtremes", () => {
  describe("when the query has no data", () => {
    it("should give undefined", () => {
      expect(getPeriodUsageExtremes(undefined)).toBeUndefined();
      expect(getPeriodUsageExtremes([])).toBeUndefined();
    });
  });

  describe("when the selection has many datasets", () => {
    it("should use the average of the selection in each period", () => {
      const extremes = getPeriodUsageExtremes([
        dataset("rollup-base", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["200", "100", "300"],
        }),
        dataset("rollup-arbitrum", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["600", "100", "300"],
        }),
      ]);

      expect(extremes?.min).toEqual({ value: 100, at: new Date(DAY_2) });
      expect(extremes?.max).toEqual({ value: 300, at: new Date(DAY_3) });
      expect(extremes?.granularity).toBe("day");
    });
  });

  describe("when a period has no blobs", () => {
    it("should not use that period", () => {
      const extremes = getPeriodUsageExtremes(
        dataset("global", {
          totalBlobs: [0, 2, 4],
          totalBlobUsageSize: ["0", "100", "400"],
        })
      );

      expect(extremes?.min).toEqual({ value: 50, at: new Date(DAY_2) });
    });
  });

  describe("when the data has the current period", () => {
    it("should not use the current period", () => {
      const extremes = getPeriodUsageExtremes(
        dataset(
          "global",
          {
            totalBlobs: [2, 2, 1],
            totalBlobUsageSize: ["100", "200", "1"],
          },
          DAY_3
        )
      );

      expect(extremes?.min).toEqual({ value: 50, at: new Date(DAY_1) });
    });
  });

  describe("when many periods have the same value", () => {
    it("should use the first period", () => {
      const extremes = getPeriodUsageExtremes(
        dataset("global", {
          totalBlobs: [1, 1, 1],
          totalBlobUsageSize: ["100", "100", "100"],
        })
      );

      expect(extremes?.min.at).toEqual(new Date(DAY_1));
      expect(extremes?.max.at).toEqual(new Date(DAY_1));
    });
  });
});

describe("getPeriodTotalUsageStats", () => {
  describe("when the query has no data", () => {
    it("should give undefined", () => {
      expect(getPeriodTotalUsageStats(undefined)).toBeUndefined();
    });
  });

  describe("when the selection has many datasets", () => {
    it("should use the total of the selection in each period", () => {
      const stats = getPeriodTotalUsageStats([
        dataset("rollup-base", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["200", "100", "300"],
          totalBlobSize: ["2000", "1000", "1000"],
        }),
        dataset("rollup-arbitrum", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["600", "100", "300"],
          totalBlobSize: ["2000", "1000", "1000"],
        }),
      ]);

      expect(stats?.min).toEqual({ value: 200, at: new Date(DAY_2) });
      expect(stats?.max).toEqual({ value: 800, at: new Date(DAY_1) });
    });

    it("should give the average total of a period", () => {
      const stats = getPeriodTotalUsageStats(
        dataset("global", {
          totalBlobs: [1, 1, 1],
          totalBlobUsageSize: ["100", "200", "600"],
          totalBlobSize: ["1000", "1000", "1000"],
        })
      );

      expect(stats?.average).toBe(300);
    });

    it("should give the largest full size of one period", () => {
      const stats = getPeriodTotalUsageStats(
        dataset("global", {
          totalBlobs: [1, 3, 2],
          totalBlobUsageSize: ["100", "200", "600"],
          totalBlobSize: ["1000", "3000", "2000"],
        })
      );

      expect(stats?.maxBlobSize).toBe(3000);
    });
  });

  describe("when the data has the current period", () => {
    it("should not use the current period", () => {
      const stats = getPeriodTotalUsageStats(
        dataset(
          "global",
          {
            totalBlobs: [1, 1, 1],
            totalBlobUsageSize: ["100", "300", "1"],
            totalBlobSize: ["1000", "1000", "1000"],
          },
          DAY_3
        )
      );

      expect(stats?.min.value).toBe(100);
      expect(stats?.average).toBe(200);
    });
  });
});

describe("formatPeriod", () => {
  describe("when the periods are days", () => {
    it("should give the date", () => {
      expect(formatPeriod(new Date(DAY_2), "day")).toBe("on Dec 2, 2026");
    });
  });

  describe("when the periods are hours", () => {
    it("should give the date and the UTC hour", () => {
      expect(formatPeriod(new Date("2026-12-02T14:00:00.000Z"), "hour")).toBe(
        "on Dec 2, 2026 at 14:00 UTC"
      );
    });
  });

  describe("when the periods are weeks", () => {
    it("should give the start of the week", () => {
      expect(formatPeriod(new Date(DAY_1), "week")).toBe(
        "in the week of Dec 1, 2026"
      );
    });
  });
});

describe("getPeriodName", () => {
  describe("when the granularity is known", () => {
    it("should give its adjective", () => {
      expect(getPeriodName("week")).toBe("weekly");
    });
  });

  describe("when the granularity is not known", () => {
    it("should use daily", () => {
      expect(getPeriodName(undefined)).toBe("daily");
    });
  });
});
