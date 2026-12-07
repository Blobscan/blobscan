import { describe, expect, it } from "vitest";

import { selectViews } from "~/components/Tabs/StatsTabs/helpers/views";
import type { StatsChartView } from "~/components/Tabs/StatsTabs/helpers/views";

const VIEWS: StatsChartView[] = [
  { page: "total-blob-gas-used", cards: [], chart: null },
  { page: "blob-gas-price", cards: [], chart: null },
];

function pages(views: StatsChartView[]) {
  return views.map((view) => view.page);
}

describe("selectViews", () => {
  describe("when the section is on the overview", () => {
    it("should show all the views", () => {
      expect(pages(selectViews("overview", VIEWS, "blob-gas-price"))).toEqual([
        "total-blob-gas-used",
        "blob-gas-price",
      ]);
    });
  });

  describe("when the section is on the detail page of a chart", () => {
    it("should show only the view of that chart", () => {
      expect(pages(selectViews("detail", VIEWS, "blob-gas-price"))).toEqual([
        "blob-gas-price",
      ]);
    });
  });

  describe("when no view has the page of the detail page", () => {
    it("should show the first view", () => {
      expect(pages(selectViews("detail", VIEWS, "eth-price"))).toEqual([
        "total-blob-gas-used",
      ]);
    });
  });
});
