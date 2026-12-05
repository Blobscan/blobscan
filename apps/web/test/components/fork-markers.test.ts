import { describe, expect, it } from "vitest";

import { getChain } from "@blobscan/chains";

import {
  getForkLabel,
  getForkMarkers,
  placeChartMarkers,
} from "~/components/TimeseriesCharts/fork-markers";

const DAYS = [
  new Date("2025-05-05T00:00:00Z"),
  new Date("2025-05-06T00:00:00Z"),
  new Date("2025-05-07T00:00:00Z"),
  new Date("2025-05-08T00:00:00Z"),
];

function marker(label: string, date: string) {
  return { label, date: new Date(date) };
}

describe("getForkLabel", () => {
  describe("when the fork is a named fork", () => {
    it("should capitalize the name", () => {
      expect(getForkLabel("pectra")).toBe("Pectra");
    });
  });

  describe("when the fork is a blob parameter only fork", () => {
    it("should write the name in capital letters", () => {
      expect(getForkLabel("bpo1")).toBe("BPO1");
    });
  });
});

describe("getForkMarkers", () => {
  describe("when the chain is mainnet", () => {
    it("should give a marker at the activation date of each mainnet fork", () => {
      const markers = getForkMarkers(getChain("mainnet").forks);

      expect(markers).toContainEqual(marker("Pectra", "2025-05-07T10:05:11Z"));
      expect(markers.map(({ label }) => label)).toEqual([
        "Dencun",
        "Pectra",
        "BPO1",
        "BPO2",
      ]);
    });
  });
});

describe("placeChartMarkers", () => {
  describe("when a fork activates in a period", () => {
    it("should place the marker in the period that contains it", () => {
      const placed = placeChartMarkers(
        [marker("Pectra", "2025-05-07T10:05:11Z")],
        DAYS,
        "day"
      );

      expect(placed).toEqual([
        { ...marker("Pectra", "2025-05-07T10:05:11Z"), index: 2 },
      ]);
    });
  });

  describe("when a fork activates at the start of a period", () => {
    it("should place the marker in that period", () => {
      const placed = placeChartMarkers(
        [marker("BPO1", "2025-05-06T00:00:00Z")],
        DAYS,
        "day"
      );

      expect(placed.map(({ index }) => index)).toEqual([1]);
    });
  });

  describe("when a fork activates before the second period", () => {
    it("should leave the marker out", () => {
      const placed = placeChartMarkers(
        [
          marker("Dencun", "2024-03-13T13:55:35Z"),
          marker("Pectra", "2025-05-05T12:00:00Z"),
        ],
        DAYS,
        "day"
      );

      expect(placed).toEqual([]);
    });
  });

  describe("when a fork activates after the last period", () => {
    it("should leave the marker out", () => {
      const placed = placeChartMarkers(
        [marker("BPO3", "2025-05-09T00:00:00Z")],
        DAYS,
        "day"
      );

      expect(placed).toEqual([]);
    });
  });

  describe("when the fork is in the last period", () => {
    it("should place the marker in the last period", () => {
      const placed = placeChartMarkers(
        [marker("BPO3", "2025-05-08T23:00:00Z")],
        DAYS,
        "day"
      );

      expect(placed.map(({ index }) => index)).toEqual([3]);
    });
  });

  describe("when the periods are weeks", () => {
    it("should place the marker in the week that contains it", () => {
      const weeks = [
        new Date("2025-04-28T00:00:00Z"),
        new Date("2025-05-05T00:00:00Z"),
      ];

      const placed = placeChartMarkers(
        [marker("Pectra", "2025-05-07T10:05:11Z")],
        weeks,
        "week"
      );

      expect(placed.map(({ index }) => index)).toEqual([1]);
    });
  });

  describe("when the data has no periods", () => {
    it("should give no markers", () => {
      expect(
        placeChartMarkers([marker("Pectra", "2025-05-07T10:05:11Z")], [], "day")
      ).toEqual([]);
    });
  });
});
