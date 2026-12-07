// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlocksTab } from "~/components/Tabs/StatsTabs/BlocksTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";

const { shown } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[], charts: 0 },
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
  TotalBlocksChart: () => {
    shown.charts += 1;

    return null;
  },
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: { totalBlocks: 10 },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderTab(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlocksTab {...PROPS} {...props} />));
}

beforeEach(() => {
  shown.cards = [];
  shown.charts = 0;
});

describe("BlocksTab", () => {
  describe("when the stats have the total blocks", () => {
    it("should show them on the total blocks card", () => {
      renderTab();

      expect(shown.cards.map((c) => [c.name, c.metric?.primary.value])).toEqual(
        [["Total Blocks", 10]]
      );
    });

    it("should show the blocks chart", () => {
      renderTab();

      expect(shown.charts).toBe(1);
    });
  });

  describe("when the tab is on the detail page of the blocks chart", () => {
    it("should show the total blocks card", () => {
      renderTab({ variant: "detail", page: "total-blocks" });

      expect(shown.cards.map((c) => c.name)).toEqual(["Total Blocks"]);
    });
  });
});
