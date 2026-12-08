// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlocksTab } from "~/components/Tabs/StatsTabs/BlocksTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";

const { shown } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[] },
}));

// The test reads the props that the tab gives to each card. ECharts does not
// draw in happy-dom, so the chart shows nothing.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/TotalBlocksChart", () => ({
  TotalBlocksChart: () => null,
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: { totalBlocks: 10 },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlocksTab {...PROPS} {...props} />));

  return shown.cards;
}

beforeEach(() => {
  shown.cards = [];
});

describe("BlocksTab", () => {
  describe("when the stats have the number of blocks", () => {
    it("should show only the total blocks card", () => {
      const cards = renderCards();

      expect(cards.map((c) => c.name)).toEqual(["Total Blocks"]);
      expect(cards[0]?.metric?.primary.value).toBe(10);
    });
  });

  describe("when the stats have no number of blocks", () => {
    it("should show the total blocks as not available", () => {
      expect(renderCards({ metrics: {} })[0]?.metric?.primary.value).toBeNull();
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the total blocks", () => {
      expect(
        renderCards({ metrics: undefined })[0]?.metric?.primary.value
      ).toBeUndefined();
    });
  });

  describe("when a filter is set", () => {
    it("should mark the card as network-wide", () => {
      expect(renderCards({ isFiltered: true })[0]?.badge).toBeTruthy();
    });
  });

  describe("when no filter is set", () => {
    it("should not mark the card", () => {
      expect(renderCards()[0]?.badge).toBeUndefined();
    });
  });
});
