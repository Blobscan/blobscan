import { describe, expect, it } from "vitest";

import { getMarkerAlignments } from "~/components/Cards/BarMarker";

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
