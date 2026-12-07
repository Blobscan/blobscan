// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { FeesTab } from "~/components/Tabs/StatsTabs/FeesTab";
import type { PeriodValueExtremes } from "~/components/Tabs/StatsTabs/helpers/periods";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const { shown } = vi.hoisted(() => ({
  shown: {
    cards: [] as MetricCardProps[],
    // The unit of the Ether axis of each fee chart.
    chartUnits: [] as (string | undefined)[],
  },
}));

// The test reads the props that the tab gives to each card. ECharts does not
// draw in happy-dom, so the charts show nothing.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/FeeUnitChart", () => ({
  FeeUnitChart: ({ ethChart }: { ethChart: { yUnit?: string } }) => {
    shown.chartUnits.push(ethChart.yUnit);

    return null;
  },
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlobBaseFee: BigInt(100),
    totalBlobAsCalldataFee: BigInt(250),
    totalBlobBaseFeeUsd: 10,
    totalBlobAsCalldataFeeUsd: 25,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<FeesTab {...PROPS} {...props} />));

  return shown.cards;
}

function card(cards: MetricCardProps[], name: string) {
  return cards.find((c) => c.name === name);
}

// The USD amount under the value of a card.
function usd(metricCard?: MetricCardProps) {
  return (metricCard?.secondaryValue as ReactElement<{ amount: number }>)?.props
    .amount;
}

function names(cards: MetricCardProps[]) {
  return cards.map((c) => c.name);
}

beforeEach(() => {
  shown.cards = [];
  shown.chartUnits = [];
});

describe("FeesTab", () => {
  describe("when the tab shows its cards", () => {
    it("should not show the blob gas price cards, which are in the Gas tab", () => {
      const names = renderCards().map((c) => c.name);

      expect(names).not.toContain("Max. Blob Gas Price");
      expect(names).not.toContain("Avg. Blob Gas Price");
    });
  });

  describe("when the network has an ETH price", () => {
    it("should show the fees in ether", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(card(cards, "Total Blob Fees")?.metric?.primary).toEqual({
        value: BigInt(100),
        type: "ethereum",
      });
      expect(card(cards, "Total Tx Fees Saved")?.metric?.primary.value).toBe(
        BigInt(150)
      );
    });

    it("should show the fees in USD under the ether amounts", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(usd(card(cards, "Total Blob Fees"))).toBe(10);
      expect(usd(card(cards, "Total Tx Fees Saved"))).toBe(15);
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the fees in ether only", () => {
      const cards = renderCards({ hasEthPrice: false });

      expect(card(cards, "Total Blob Fees")?.metric?.primary.value).toBe(
        BigInt(100)
      );
      expect(card(cards, "Total Blob Fees")?.secondaryValue).toBeUndefined();
      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        false
      );
    });
  });

  describe("when it is not known if the network has an ETH price", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: undefined });

      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        true
      );
    });
  });

  describe("when the stats load", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: true, metrics: undefined });

      expect(card(cards, "Total Blob Fees")?.isSecondaryValueLoading).toBe(
        true
      );
    });
  });

  describe("when the metrics have the execution fees", () => {
    it("should show the total fees and the burned fees", () => {
      const cards = renderCards({
        hasEthPrice: false,
        metrics: {
          ...PROPS.metrics,
          totalExecutionBaseFee: BigInt(60),
          totalPriorityFee: BigInt(20),
        },
      });

      expect(card(cards, "Total Fees")?.metric?.primary.value).toBe(
        BigInt(180)
      );
      expect(card(cards, "ETH Burned")?.metric?.primary.value).toBe(
        BigInt(160)
      );
    });
  });

  describe("when the execution fees are not known", () => {
    it("should show the total fees as not available", () => {
      const cards = renderCards({ hasEthPrice: false });

      expect(card(cards, "Total Fees")?.metric?.primary.value).toBeNull();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should not show a bar under the average fee per transaction", () => {
      expect(card(renderCards(), "Avg. Fee per Tx")?.footer).toBeUndefined();
    });

    it("should not show a bar under the average maximum blob gas fee", () => {
      expect(
        card(renderCards(), "Avg. Max Blob Gas Fee")?.footer
      ).toBeUndefined();
    });
  });

  describe("when the tab shows the wasted blob fees", () => {
    it("should show a bar that compares them with the blob fees", () => {
      expect(card(renderCards(), "Wasted Blob Fees")?.footer).toBeTruthy();
    });
  });

  describe("when the tab is on a detail page", () => {
    it("should show a bar under the average fee per transaction", () => {
      expect(
        card(
          renderCards({ variant: "detail", page: "fee-per-tx" }),
          "Avg. Fee per Tx"
        )?.footer
      ).toBeTruthy();
    });

    it("should show a bar under the average maximum blob gas fee", () => {
      expect(
        card(
          renderCards({ variant: "detail", page: "fee-per-tx" }),
          "Avg. Max Blob Gas Fee"
        )?.footer
      ).toBeTruthy();
    });
  });

  describe("when the metrics have all the fees", () => {
    const METRICS: StatsSectionProps["metrics"] = {
      totalTransactions: 4,
      totalUsdPricedTransactions: 2,
      totalBlobBaseFee: BigInt(100),
      totalExecutionBaseFee: BigInt(60),
      totalPriorityFee: BigInt(20),
      totalBlobAsCalldataFee: BigInt(250),
      totalBlobBaseFeeUsd: 10,
      totalExecutionBaseFeeUsd: 6,
      totalPriorityFeeUsd: 2,
      totalBlobAsCalldataFeeUsd: 25,
      totalBlobSize: BigInt(1000),
      totalBlobUsageSize: BigInt(750),
    };

    it("should show the average fee per transaction", () => {
      expect(
        card(renderCards({ metrics: METRICS }), "Avg. Fee per Tx")?.metric
          ?.primary.value
      ).toBe(45);
    });

    it("should show the blob fees of the unused blob space", () => {
      // A quarter of the blob space is unused.
      expect(
        card(renderCards({ metrics: METRICS }), "Wasted Blob Fees")?.metric
          ?.primary.value
      ).toBe(BigInt(25));
    });
  });

  describe("when no transaction has a USD price", () => {
    it("should show the total fees in ether with no USD value", () => {
      const totalFees = card(
        renderCards({
          hasEthPrice: true,
          metrics: {
            ...PROPS.metrics,
            totalBlobBaseFeeUsd: undefined,
            totalExecutionBaseFee: BigInt(60),
            totalPriorityFee: BigInt(20),
          },
        }),
        "Total Fees"
      );

      expect(totalFees?.metric?.primary.value).toBe(BigInt(180));
      expect(totalFees?.secondaryValue).toBeUndefined();
    });
  });

  describe("when the blob usage size is not known", () => {
    it("should show the wasted blob fees as not available", () => {
      expect(
        card(renderCards(), "Wasted Blob Fees")?.metric?.primary.value
      ).toBeNull();
    });
  });

  describe("when a detail page has periods with transactions", () => {
    it("should give the lowest and the highest averages of one period to the bar", () => {
      const datasets = [
        {
          id: "rollup-base",
          granularity: "day",
          source: {
            timestamp: [
              new Date("2026-12-01T00:00:00Z"),
              new Date("2026-12-02T00:00:00Z"),
            ],
            totalTransactions: [2, 3],
            totalMaxBlobGasFee: ["40", "90"],
          },
        },
      ] as unknown as TimeseriesDataset[];
      const footer = card(
        renderCards({
          variant: "detail",
          page: "fee-per-tx",
          categorized: { datasets, isLoading: false },
        }),
        "Avg. Max Blob Gas Fee"
      )?.footer as ReactElement<{ extremes?: PeriodValueExtremes }>;

      expect(footer.props.extremes?.min).toEqual({
        value: 20,
        at: new Date("2026-12-01T00:00:00Z"),
      });
      expect(footer.props.extremes?.max).toEqual({
        value: 30,
        at: new Date("2026-12-02T00:00:00Z"),
      });
    });
  });

  describe("when no filter is set", () => {
    it("should not mark a card", () => {
      expect(renderCards().some((c) => c.badge)).toBe(false);
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show the cards of the total fees and of the fee per transaction", () => {
      expect(names(renderCards())).toEqual([
        "Total Fees",
        "ETH Burned",
        "Total Blob Fees",
        "Total Tx Fees Saved",
        "Wasted Blob Fees",
        "Avg. Fee per Tx",
        "Avg. Max Blob Gas Fee",
      ]);
    });
  });

  describe("when the tab is on the detail page of the fees", () => {
    it("should show only the cards of the total fees", () => {
      expect(names(renderCards({ variant: "detail", page: "fees" }))).toEqual([
        "Total Fees",
        "ETH Burned",
        "Total Blob Fees",
        "Total Tx Fees Saved",
        "Wasted Blob Fees",
      ]);
    });
  });

  describe("when the tab is on the detail page of the fee per transaction", () => {
    it("should show only the cards of the averages of a transaction", () => {
      expect(
        names(renderCards({ variant: "detail", page: "fee-per-tx" }))
      ).toEqual(["Avg. Fee per Tx", "Avg. Max Blob Gas Fee"]);
    });
  });

  describe("when the tab shows the fee charts", () => {
    it("should show the fees in Ether, not in Gwei", () => {
      renderCards({ hasEthPrice: true });

      expect(shown.chartUnits.length).toBeGreaterThan(0);
      expect(shown.chartUnits.every((unit) => unit === "Ether")).toBe(true);
    });
  });
});
