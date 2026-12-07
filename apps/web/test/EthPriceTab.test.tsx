// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { EthPriceTab } from "~/components/Tabs/StatsTabs/EthPriceTab";
import { PriceRangeBar } from "~/components/Tabs/StatsTabs/helpers/cards";
import type { PriceRangeBarProps } from "~/components/Tabs/StatsTabs/helpers/cards";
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
vi.mock("~/components/TimeseriesCharts/EthPriceChart", () => ({
  EthPriceChart: () => null,
}));

const MIN_AT = new Date("2026-01-02T08:00:00Z");
const MAX_AT = new Date("2026-03-14T22:30:00Z");

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    minEthPrice: 1800,
    minEthPriceAt: MIN_AT,
    maxEthPrice: 4800,
    maxEthPriceAt: MAX_AT,
    avgEthPrice: 3100,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards() {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<EthPriceTab {...PROPS} />));

  return shown.cards;
}

beforeEach(() => {
  shown.cards = [];
});

describe("EthPriceTab", () => {
  describe("when the stats have the ETH prices", () => {
    it("should show the max. and the avg. ETH price cards", () => {
      expect(renderCards().map((c) => c.name)).toEqual([
        "Max. ETH Price",
        "Avg. ETH Price",
      ]);
    });

    it("should show the date under the max. ETH price", () => {
      expect(
        renderCards().find((c) => c.name === "Max. ETH Price")?.secondaryValue
      ).toBe("on Mar 14, 2026");
    });

    it("should show the price range under the avg. ETH price", () => {
      const footer = renderCards().find((c) => c.name === "Avg. ETH Price")
        ?.footer as ReactElement<PriceRangeBarProps>;

      expect(footer.type).toBe(PriceRangeBar);
      expect(footer.props).toMatchObject({
        min: 1800,
        minAt: MIN_AT,
        max: 4800,
        maxAt: MAX_AT,
        avg: 3100,
        type: "fiat",
      });
    });
  });
});
