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
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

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

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<EthPriceTab {...PROPS} {...props} />));

  return shown.cards;
}

function rangeProps(props?: Partial<StatsSectionProps>) {
  const footer = renderCards(props).find((c) => c.name === "Avg. ETH Price")
    ?.footer as ReactElement<PriceRangeBarProps>;

  return footer.props;
}

// Two days with average prices of 3000 and 3500.
const DAILY_PRICES = {
  datasets: {
    id: "global",
    granularity: "day",
    source: {
      timestamp: ["2026-12-01T00:00:00.000Z", "2026-12-02T00:00:00.000Z"],
      avgEthPrice: [3000, 3500],
    },
  } as unknown as TimeseriesDataset,
  isLoading: false,
};

beforeEach(() => {
  shown.cards = [];
});

describe("EthPriceTab", () => {
  describe("when the stats have the ETH prices", () => {
    it("should show only the avg. ETH price card", () => {
      expect(renderCards().map((c) => c.name)).toEqual(["Avg. ETH Price"]);
    });

    it("should show the price range under the avg. ETH price", () => {
      const footer = renderCards().find((c) => c.name === "Avg. ETH Price")
        ?.footer as ReactElement<PriceRangeBarProps>;

      expect(footer.type).toBe(PriceRangeBar);
      expect(footer.props).toMatchObject({
        prices: {
          min: 1800,
          minAt: MIN_AT,
          max: 4800,
          maxAt: MAX_AT,
          avg: 3100,
        },
        type: "fiat",
      });
    });
  });

  describe("when the tab is on the detail page", () => {
    it("should give the lowest and the highest daily averages to the bar", () => {
      const { averages } = rangeProps({
        variant: "detail",
        global: DAILY_PRICES,
      });

      expect(averages?.min.value).toBe(3000);
      expect(averages?.max.value).toBe(3500);
      expect(averages?.granularity).toBe("day");
    });

    it("should load the bar while the periods load", () => {
      expect(
        rangeProps({ variant: "detail", global: { isLoading: true } }).isLoading
      ).toBe(true);
    });
  });

  describe("when the tab is on the overview", () => {
    it("should give no averages to the bar", () => {
      expect(rangeProps({ global: DAILY_PRICES }).averages).toBeUndefined();
    });
  });
});
