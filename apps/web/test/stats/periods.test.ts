import { describe, expect, it } from "vitest";

import {
  formatPeriod,
  getPeriodName,
  getPeriodValueExtremes,
} from "~/components/Tabs/StatsTabs/helpers/periods";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";

function dataset(
  avgEthPrice: (number | null)[],
  currentPeriod?: string
): TimeseriesDataset {
  return {
    id: "global",
    granularity: "day",
    currentPeriod: currentPeriod ? { timestamp: currentPeriod } : undefined,
    source: {
      timestamp: avgEthPrice.map((_, i) => `2026-12-0${i + 1}T00:00:00.000Z`),
      avgEthPrice,
    },
  } as unknown as TimeseriesDataset;
}

describe("getPeriodValueExtremes", () => {
  describe("when the query has no data", () => {
    it("should give no extremes", () => {
      expect(getPeriodValueExtremes(undefined, "avgEthPrice")).toBeUndefined();
    });
  });

  describe("when the periods have values", () => {
    it("should give the lowest and the highest values and their periods", () => {
      expect(
        getPeriodValueExtremes(dataset([3000, 2500, 4000]), "avgEthPrice")
      ).toEqual({
        min: { value: 2500, at: new Date("2026-12-02T00:00:00.000Z") },
        max: { value: 4000, at: new Date("2026-12-03T00:00:00.000Z") },
        granularity: "day",
      });
    });
  });

  describe("when a period has no value", () => {
    it("should not use it", () => {
      const extremes = getPeriodValueExtremes(
        dataset([3000, null, 4000]),
        "avgEthPrice"
      );

      expect(extremes?.min.value).toBe(3000);
    });
  });

  describe("when the data has the current period", () => {
    it("should not use it", () => {
      const extremes = getPeriodValueExtremes(
        dataset([3000, 4000, 9000], "2026-12-03T00:00:00.000Z"),
        "avgEthPrice"
      );

      expect(extremes?.max.value).toBe(4000);
    });
  });

  describe("when no period has a value", () => {
    it("should give no extremes", () => {
      expect(
        getPeriodValueExtremes(dataset([null, null]), "avgEthPrice")
      ).toBeUndefined();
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
