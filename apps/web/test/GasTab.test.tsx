// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { GasTab } from "~/components/Tabs/StatsTabs/GasTab";
import { PriceRangeBar } from "~/components/Tabs/StatsTabs/helpers/cards";
import type { PriceRangeBarProps } from "~/components/Tabs/StatsTabs/helpers/cards";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const { shown } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[] },
}));

// The test reads the props that the tab gives to each card. ECharts does not
// draw in happy-dom, so the charts show nothing.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/TotalBlobGasUsedChart", () => ({
  TotalBlobGasUsedChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/BlobGasPriceChart", () => ({
  BlobGasPriceChart: () => null,
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlobGasUsed: BigInt(600),
    avgBlobGasPrice: 3,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<GasTab {...PROPS} {...props} />));

  return shown.cards;
}

function card(cards: MetricCardProps[], name: string) {
  return cards.find((c) => c.name === name);
}

beforeEach(() => {
  shown.cards = [];
});

describe("GasTab", () => {
  describe("when the stats have the blob gas used and its price", () => {
    it("should show the gas used and the gas price cards", () => {
      expect(renderCards().map((c) => c.name)).toEqual([
        "Total Blob Gas Used",
        "Max. Blob Gas Price",
        "Avg. Blob Gas Price",
      ]);
    });

    it("should show the total blob gas used", () => {
      expect(
        card(renderCards(), "Total Blob Gas Used")?.metric?.primary.value
      ).toBe(BigInt(600));
    });
  });

  describe("when the max. blob gas price has a date", () => {
    it("should show the date under the max. blob gas price", () => {
      const cards = renderCards({
        metrics: {
          ...PROPS.metrics,
          maxBlobGasPrice: BigInt(9),
          maxBlobGasPriceAt: new Date("2026-03-14T22:30:00Z"),
        },
      });

      expect(card(cards, "Max. Blob Gas Price")?.secondaryValue).toBe(
        "on Mar 14, 2026"
      );
    });
  });

  describe("when the max. blob gas price has no date", () => {
    it("should show no date", () => {
      expect(
        card(renderCards(), "Max. Blob Gas Price")?.secondaryValue
      ).toBeUndefined();
    });
  });

  describe("when the stats have the lowest and the highest gas prices", () => {
    it("should show their range under the avg. blob gas price", () => {
      const maxAt = new Date("2026-03-14T22:30:00Z");
      const footer = card(
        renderCards({
          metrics: {
            ...PROPS.metrics,
            minBlobGasPrice: BigInt(1),
            maxBlobGasPrice: BigInt(9),
            maxBlobGasPriceAt: maxAt,
          },
        }),
        "Avg. Blob Gas Price"
      )?.footer as ReactElement<PriceRangeBarProps>;

      expect(footer.type).toBe(PriceRangeBar);
      expect(footer.props).toMatchObject({
        min: BigInt(1),
        max: BigInt(9),
        maxAt,
        avg: 3,
        type: "ethereum",
      });
    });
  });

  describe("when the tab is on the detail page of a chart", () => {
    it("should show only the cards of the blob gas price chart", () => {
      const names = renderCards({
        variant: "detail",
        page: "blob-gas-price",
      }).map((c) => c.name);

      expect(names).toEqual(["Max. Blob Gas Price", "Avg. Blob Gas Price"]);
    });

    it("should give the lowest and the highest daily average gas prices to the bar", () => {
      const footer = card(
        renderCards({
          variant: "detail",
          page: "blob-gas-price",
          global: {
            datasets: {
              id: "global",
              granularity: "day",
              source: {
                timestamp: [
                  "2026-12-01T00:00:00.000Z",
                  "2026-12-02T00:00:00.000Z",
                ],
                avgBlobGasPrice: [5, 2],
              },
            } as unknown as TimeseriesDataset,
            isLoading: false,
          },
        }),
        "Avg. Blob Gas Price"
      )?.footer as ReactElement<PriceRangeBarProps>;

      expect(footer.props.averages?.min.value).toBe(2);
      expect(footer.props.averages?.max.value).toBe(5);
    });

    it("should show only the card of the blob gas used chart", () => {
      const names = renderCards({
        variant: "detail",
        page: "total-blob-gas-used",
      }).map((c) => c.name);

      expect(names).toEqual(["Total Blob Gas Used"]);
    });
  });

  describe("when a filter is set", () => {
    it("should mark only the blob gas price cards as network-wide", () => {
      const marked = renderCards({ isFiltered: true })
        .filter((c) => c.badge)
        .map((c) => c.name);

      expect(marked).toEqual(["Max. Blob Gas Price", "Avg. Blob Gas Price"]);
    });
  });

  describe("when no filter is set", () => {
    it("should not mark a card", () => {
      expect(renderCards().some((c) => c.badge)).toBe(false);
    });
  });
});
