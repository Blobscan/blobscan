import { describe, expect, it } from "vitest";

import {
  getMarkerAlignments,
  placeMarkerLabels,
} from "~/components/Cards/BarMarker";

describe("getMarkerAlignments", () => {
  describe("when the bar has one marker", () => {
    it("should center its label", () => {
      expect(getMarkerAlignments([{ position: 0.4 }])).toEqual(["center"]);
    });
  });

  describe("when two markers are far apart", () => {
    it("should center both labels", () => {
      expect(
        getMarkerAlignments([{ position: 0.2 }, { position: 0.8 }])
      ).toEqual(["center", "center"]);
    });
  });

  describe("when two markers are near", () => {
    it("should put the labels on the outer sides of their lines", () => {
      expect(
        getMarkerAlignments([{ position: 0.45 }, { position: 0.55 }])
      ).toEqual(["end", "start"]);
    });

    it("should use the positions, not the order of the markers", () => {
      expect(
        getMarkerAlignments([{ position: 0.55 }, { position: 0.45 }])
      ).toEqual(["start", "end"]);
    });
  });

  describe("when a marker has its own side", () => {
    it("should keep that side", () => {
      expect(
        getMarkerAlignments([
          { position: 0.45, align: "center" },
          { position: 0.55 },
        ])
      ).toEqual(["center", "start"]);
    });
  });
});

describe("placeMarkerLabels", () => {
  // The label line is 200 px wide.
  const WIDTH = 200;

  describe("when a label fits at its line", () => {
    it("should put the middle of a centered label on the line", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.5, align: "center", width: 40 },
        ])
      ).toEqual([80]);
    });

    it("should put the label on its side of the line", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.5, align: "end", width: 40 },
          { position: 0.9, align: "start", width: 10 },
        ])
      ).toEqual([60, 180]);
    });
  });

  describe("when a label is near the left end of the bar", () => {
    it("should keep it on the bar", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.05, align: "center", width: 60 },
        ])
      ).toEqual([0]);
    });
  });

  describe("when a label is near the right end of the bar", () => {
    it("should keep it on the bar", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.98, align: "center", width: 60 },
        ])
      ).toEqual([140]);
    });
  });

  describe("when two labels near an end of the bar would cover each other", () => {
    it("should move them apart near the left end", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.01, align: "end", width: 60 },
          { position: 0.05, align: "start", width: 60 },
        ])
      ).toEqual([0, 64]);
    });

    it("should move them apart near the right end", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.95, align: "end", width: 60 },
          { position: 0.99, align: "start", width: 60 },
        ])
      ).toEqual([76, 140]);
    });

    it("should use the positions, not the order of the markers", () => {
      expect(
        placeMarkerLabels(WIDTH, [
          { position: 0.05, align: "start", width: 60 },
          { position: 0.01, align: "end", width: 60 },
        ])
      ).toEqual([64, 0]);
    });
  });
});
