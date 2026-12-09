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
import { setupReducedMotionRoot } from "../helpers/reduced-motion-root";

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
  FeeUnitChart: ({ ethChart }: { ethChart: { yDisplayUnit?: string } }) => {
    shown.chartUnits.push(ethChart.yDisplayUnit);

    return null;
  },
}));
// Some charts of the tab are not in a FeeUnitChart, for example the Fees by
// Rollup chart. They draw nothing.
vi.mock("~/components/Charts/ChartBase", async () => ({
  ChartBase: (await import("../helpers/chart-base")).FakeChartBase,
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

let container: HTMLDivElement;

function renderCards(props: Partial<StatsSectionProps> = {}) {
  container = document.createElement("div");
  const root = createRoot(container);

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

const { container: footerContainer, render: renderFooter } =
  setupReducedMotionRoot();

// The legend items of the bar under a card.
function legendItems() {
  return [...footerContainer.querySelectorAll<HTMLElement>("button")]
    .filter((button) => !button.hasAttribute("aria-label"))
    .map((button) => button.textContent);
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

      expect(card(cards, "Total Tx Fees Saved")?.metric?.primary).toEqual({
        value: BigInt(150),
        type: "ethereum",
      });
    });

    it("should show the fees in USD under the ether amounts", () => {
      const cards = renderCards({ hasEthPrice: true });

      expect(usd(card(cards, "Total Tx Fees Saved"))).toBe(15);
    });
  });

  describe("when the network has no ETH price", () => {
    it("should show the fees in ether only", () => {
      const cards = renderCards({ hasEthPrice: false });

      const saved = card(cards, "Total Tx Fees Saved");

      expect(saved?.metric?.primary.value).toBe(BigInt(150));
      expect(saved?.secondaryValue).toBeUndefined();
      expect(saved?.isSecondaryValueLoading).toBe(false);
    });
  });

  describe("when it is not known if the network has an ETH price", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: undefined });

      expect(card(cards, "Total Tx Fees Saved")?.isSecondaryValueLoading).toBe(
        true
      );
    });
  });

  describe("when the stats load", () => {
    it("should show the USD amounts as loading", () => {
      const cards = renderCards({ hasEthPrice: true, metrics: undefined });

      expect(card(cards, "Total Tx Fees Saved")?.isSecondaryValueLoading).toBe(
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
          renderCards({ variant: "detail", page: "avg-fees" }),
          "Avg. Fee per Tx"
        )?.footer
      ).toBeTruthy();
    });

    it("should show a bar under the average maximum blob gas fee", () => {
      expect(
        card(
          renderCards({ variant: "detail", page: "avg-fees" }),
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
          page: "avg-fees",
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
        "Total Fees by Rollup",
        "Wasted Blob Fees",
        "ETH Burned",
        "Total Tx Fees Saved",
        "Avg. Fee per Tx",
        "Avg. Max Blob Gas Fee",
        "Avg. Cost per Blob",
        "Avg. Cost per KiB",
        "Blob Fee Headroom",
      ]);
    });
  });

  describe("when the tab is on the detail page of a chart", () => {
    it.each([
      { page: "fees", cards: ["Total Fees", "ETH Burned"] },
      {
        page: "total-fees",
        cards: ["Total Fees by Rollup", "Wasted Blob Fees"],
      },
      { page: "tx-fees-saved", cards: ["Total Tx Fees Saved"] },
      { page: "avg-fees", cards: ["Avg. Fee per Tx", "Avg. Max Blob Gas Fee"] },
      {
        page: "blob-cost-per-kib",
        cards: ["Avg. Cost per Blob", "Avg. Cost per KiB"],
      },
      { page: "blob-fee-headroom", cards: ["Blob Fee Headroom"] },
    ] as const)(
      "should show only the cards of the $page chart",
      ({ page, cards }) => {
        expect(names(renderCards({ variant: "detail", page }))).toEqual(cards);
      }
    );

    // The Blob Fee Headroom chart has no USD form, so it is not in a
    // FeeUnitChart.
    it.each([
      { page: "fees", charts: 1 },
      { page: "total-fees", charts: 1 },
      { page: "tx-fees-saved", charts: 1 },
      { page: "avg-fees", charts: 1 },
      { page: "blob-cost-per-kib", charts: 1 },
      { page: "blob-fee-headroom", charts: 0 },
    ] as const)("should show only the $page chart", ({ page, charts }) => {
      renderCards({ variant: "detail", page });

      expect(shown.chartUnits).toHaveLength(charts);
    });
  });

  describe("when the tab is on the detail page of a chart", () => {
    it.each(["fees", "total-fees"] as const)(
      "should show the cards of the %s page on one line",
      (page) => {
        renderCards({ variant: "detail", page });

        expect(container.querySelectorAll("[data-row-break]")).toHaveLength(0);
      }
    );
  });

  describe("when the tab is on the overview", () => {
    it("should show the three cards with a bar on the first line", () => {
      renderCards();

      const rowBreak = container.querySelector("[data-row-break]");
      const cardsBefore = [];

      for (let el = rowBreak?.previousElementSibling; el; ) {
        cardsBefore.push(el);
        el = el.previousElementSibling;
      }

      expect(container.querySelectorAll("[data-row-break]")).toHaveLength(1);
      // Total Fees, Total Fees by Rollup and Wasted Blob Fees.
      expect(cardsBefore).toHaveLength(3);
    });
  });

  describe("when the tab shows the fee charts", () => {
    it("should show the fees in Ether, not in Gwei", () => {
      renderCards({ hasEthPrice: true });

      expect(shown.chartUnits.length).toBeGreaterThan(0);
      expect(shown.chartUnits.every((unit) => unit === "ether")).toBe(true);
    });
  });

  describe("when the total fees card shows the fee types", () => {
    const METRICS: StatsSectionProps["metrics"] = {
      totalBlobBaseFee: BigInt(2e18),
      totalExecutionBaseFee: BigInt(5e17),
      totalPriorityFee: BigInt(5e17),
      totalBlobBaseFeeUsd: 8000,
      totalExecutionBaseFeeUsd: 2000,
      totalPriorityFeeUsd: 2000,
    };

    async function renderTotalFeesBar(hasEthPrice: boolean) {
      const footer = card(
        renderCards({ hasEthPrice, metrics: METRICS }),
        "Total Fees"
      )?.footer;

      await renderFooter(footer);
    }

    it("should show the amount in ether of each fee type in the legend", async () => {
      await renderTotalFeesBar(true);

      expect(legendItems()).toEqual([
        "Execution base0.5 Ether",
        "Priority0.5 Ether",
        "Blob2 Ether",
      ]);
    });

    it("should show the USD value and the share in the tooltip", async () => {
      await renderTotalFeesBar(true);

      await act(async () =>
        footerContainer
          .querySelector<HTMLElement>(
            '[role="group"] button[aria-label="Blob"]'
          )
          ?.focus()
      );

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Blob2 Ether$8,000.0066.7% of the total"
      );
    });

    describe("when the network has no ETH price", () => {
      it("should show no USD value in the tooltip", async () => {
        await renderTotalFeesBar(false);

        await act(async () =>
          footerContainer
            .querySelector<HTMLElement>(
              '[role="group"] button[aria-label="Blob"]'
            )
            ?.focus()
        );

        expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
          "Blob2 Ether66.7% of the total"
        );
      });
    });
  });

  describe("when the tab shows the total fees by rollup", () => {
    function fees(
      blob: number,
      usd?: number
    ): NonNullable<StatsSectionProps["metrics"]> {
      return {
        totalBlobBaseFee: BigInt(blob),
        totalExecutionBaseFee: BigInt(0),
        totalPriorityFee: BigInt(0),
        totalBlobBaseFeeUsd: usd,
      };
    }

    const DIMENSION_METRICS: StatsSectionProps["dimensionMetrics"] = [
      { id: "category-other", metrics: fees(3e18, 12000) },
      { id: "rollup-base", metrics: fees(1e18, 4000) },
      { id: "rollup-arbitrum", metrics: fees(4e18, 16000) },
      // A rollup with no blob transactions in the period.
      { id: "rollup-optimism", metrics: {} },
    ];

    async function renderRollupBar(
      props: Partial<StatsSectionProps> = {},
      hasEthPrice = true
    ) {
      const footer = card(
        renderCards({
          hasEthPrice,
          dimensionMetrics: DIMENSION_METRICS,
          ...props,
        }),
        "Total Fees by Rollup"
      )?.footer;

      await renderFooter(footer);
    }

    it("should show the total fees of the selection as the value", () => {
      const cards = renderCards({
        hasEthPrice: false,
        metrics: {
          ...PROPS.metrics,
          totalExecutionBaseFee: BigInt(60),
          totalPriorityFee: BigInt(20),
        },
      });

      expect(card(cards, "Total Fees by Rollup")?.metric?.primary.value).toBe(
        BigInt(180)
      );
    });

    it("should show the rollups with fees from the largest fee, then the other category", async () => {
      await renderRollupBar();

      expect(legendItems()).toEqual([
        "Arbitrum4 Ether",
        "Base1 Ether",
        "Other3 Ether",
      ]);
    });

    it("should show the USD value and the share in the tooltip", async () => {
      await renderRollupBar();

      await act(async () =>
        footerContainer
          .querySelector<HTMLElement>(
            '[role="group"] button[aria-label="Arbitrum"]'
          )
          ?.focus()
      );

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Arbitrum4 Ether$16,000.0050% of the total"
      );
    });

    describe("when the rollup metrics load", () => {
      it("should show a placeholder and no legend", async () => {
        await renderRollupBar({ dimensionMetrics: undefined });

        expect(legendItems()).toEqual([]);
        expect(footerContainer.querySelector('[role="group"]')).toBeNull();
      });
    });

    describe("when a rollup has no execution fee data", () => {
      it("should show that the execution fee data is not available", async () => {
        await renderRollupBar({
          dimensionMetrics: [
            { id: "rollup-base", metrics: { totalBlobBaseFee: BigInt(1e18) } },
          ],
        });

        expect(footerContainer.textContent).toBe("No execution fee data");
      });
    });

    describe("when there are more rollups than the bar shows", () => {
      const ROLLUPS = [
        "arbitrum",
        "base",
        "blast",
        "linea",
        "mode",
        "optimism",
        "scroll",
        "starknet",
        "zksync",
        "zora",
        "taiko",
        "mantle",
      ] as const;

      function manyRollups(
        count: number
      ): StatsSectionProps["dimensionMetrics"] {
        return [
          { id: "category-other", metrics: fees(1e17, 400) },
          ...ROLLUPS.slice(0, count).map((rollup, i) => ({
            id: `rollup-${rollup}` as const,
            metrics: fees((12 - i) * 1e18, (12 - i) * 4000),
          })),
        ];
      }

      it("should show the 9 largest rollups, the other rollups together, then the other category", async () => {
        await renderRollupBar({ dimensionMetrics: manyRollups(12) });

        expect(legendItems()).toEqual([
          "Arbitrum12 Ether",
          "Base11 Ether",
          "Blast10 Ether",
          "Linea9 Ether",
          "Mode8 Ether",
          "Optimism7 Ether",
          "Scroll6 Ether",
          "Starknet5 Ether",
          "zkSync4 Ether",
          "3 more rollups6 Ether",
          "Other0.1 Ether",
        ]);
      });

      it("should show one segment for the other rollups together", async () => {
        await renderRollupBar({ dimensionMetrics: manyRollups(12) });

        expect(
          footerContainer.querySelectorAll('[role="group"] button')
        ).toHaveLength(11);
      });

      it("should show the sum of the other rollups in the tooltip of their segment", async () => {
        await renderRollupBar({ dimensionMetrics: manyRollups(12) });

        await act(async () =>
          footerContainer
            .querySelector<HTMLElement>(
              '[role="group"] button[aria-label="3 more rollups"]'
            )
            ?.focus()
        );

        expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
          "3 more rollups6 Ether$24,000.007.7% of the total"
        );
      });

      it("should show up to 20 rollups on the detail page", async () => {
        await renderRollupBar({
          variant: "detail",
          page: "total-fees",
          dimensionMetrics: manyRollups(12),
        });

        expect(legendItems()).toHaveLength(13);
        expect(footerContainer.textContent).not.toContain("more rollups");
      });
    });

    describe("when some rollups have less than 1% of the total fees", () => {
      const SMALL_ROLLUPS: StatsSectionProps["dimensionMetrics"] = [
        { id: "category-other", metrics: fees(10e18) },
        { id: "rollup-base", metrics: fees(60e18) },
        { id: "rollup-arbitrum", metrics: fees(29e18) },
        { id: "rollup-zora", metrics: fees(6e17) },
        { id: "rollup-mode", metrics: fees(4e17) },
      ];

      it("should show these rollups together in one segment", async () => {
        await renderRollupBar({ dimensionMetrics: SMALL_ROLLUPS });

        expect(legendItems()).toEqual([
          "Base60 Ether",
          "Arbitrum29 Ether",
          "2 more rollups1 Ether",
          "Other10 Ether",
        ]);
      });

      it("should keep the segment of a rollup that is the only small one", async () => {
        await renderRollupBar({
          dimensionMetrics: SMALL_ROLLUPS?.slice(0, 4),
        });

        expect(legendItems()).toEqual([
          "Base60 Ether",
          "Arbitrum29 Ether",
          "Zora0.6 Ether",
          "Other10 Ether",
        ]);
      });
    });

    describe("when a rollup has exactly 1% of the total fees", () => {
      // The amounts are in ether. A number does not hold these amounts in
      // wei exactly, so the test makes them from integers.
      function etherFees(ether: number) {
        return {
          ...fees(0),
          totalBlobBaseFee: BigInt(ether) * BigInt(1e18),
        };
      }

      it("should show that rollup with its own segment", async () => {
        await renderRollupBar({
          dimensionMetrics: [
            { id: "category-other", metrics: etherFees(100) },
            { id: "rollup-base", metrics: etherFees(12000) },
            { id: "rollup-zora", metrics: etherFees(123) },
            { id: "rollup-blast", metrics: etherFees(39) },
            { id: "rollup-mode", metrics: etherFees(38) },
          ],
        });

        expect(legendItems()).toEqual([
          "Base12K Ether",
          "Zora123 Ether",
          "2 more rollups77 Ether",
          "Other100 Ether",
        ]);
      });
    });

    describe("when all the rollups have less than 1% of the total fees", () => {
      it("should show the rollups together in one segment with their number", async () => {
        await renderRollupBar({
          dimensionMetrics: [
            { id: "category-other", metrics: fees(99e18) },
            { id: "rollup-base", metrics: fees(6e17) },
            { id: "rollup-arbitrum", metrics: fees(4e17) },
          ],
        });

        expect(legendItems()).toEqual(["2 rollups1 Ether", "Other99 Ether"]);
      });
    });

    describe("when only one rollup is more than the bar shows", () => {
      it("should show that rollup with its own segment", async () => {
        const dimensionMetrics: StatsSectionProps["dimensionMetrics"] = [
          "arbitrum",
          "base",
          "blast",
          "linea",
          "mode",
          "optimism",
          "scroll",
          "starknet",
          "zksync",
          "zora",
        ].map((rollup, i) => ({
          id: `rollup-${rollup}` as "rollup-base",
          metrics: fees((12 - i) * 1e18),
        }));

        await renderRollupBar({ dimensionMetrics });

        expect(legendItems()).toHaveLength(10);
        expect(footerContainer.textContent).not.toContain("more rollups");
      });
    });
  });

  describe("when the bar of an average fee has periods with different averages", () => {
    const DATASETS = [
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

    async function renderAvgMaxBar() {
      const footer = card(
        renderCards({
          variant: "detail",
          page: "avg-fees",
          metrics: { avgMaxBlobGasFee: 26 },
          categorized: { datasets: DATASETS, isLoading: false },
        }),
        "Avg. Max Blob Gas Fee"
      )?.footer;

      await renderFooter(footer);
    }

    function markerLabel(name: string) {
      return [...footerContainer.querySelectorAll<HTMLElement>("button")].find(
        (b) => b.textContent?.startsWith(name)
      );
    }

    it("should show markers with the lowest and the highest averages", async () => {
      await renderAvgMaxBar();

      expect(markerLabel("Min avg")?.textContent).toBe("Min avg 20 wei");
      expect(markerLabel("Max avg")?.textContent).toBe("Max avg 30 wei");
    });

    it("should show the period of an average in the tooltip of its marker", async () => {
      await renderAvgMaxBar();

      await act(async () => markerLabel("Max avg")?.focus());

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Highest daily average30 wei on Dec 2, 2026"
      );
    });

    it("should not show the amounts of the ends under the bar", async () => {
      await renderAvgMaxBar();

      expect(
        footerContainer.querySelector('button[aria-label^="Lowest"]')
      ).toBeNull();
    });
  });

  describe("when the average maximum blob gas fee has an ETH price", () => {
    it("should show the USD value under the amount", () => {
      const cards = renderCards({
        hasEthPrice: true,
        metrics: { avgMaxBlobGasFee: 5e10, avgEthPrice: 4000 },
      });

      // 50 Gwei at $4,000 for each ether.
      expect(usd(card(cards, "Avg. Max Blob Gas Fee"))).toBeCloseTo(0.0002);
    });
  });

  describe("when the average maximum blob gas fee has no ETH price", () => {
    it("should show the amount with no USD value", () => {
      const avgMax = card(
        renderCards({
          hasEthPrice: false,
          metrics: { avgMaxBlobGasFee: 5e10 },
        }),
        "Avg. Max Blob Gas Fee"
      );

      expect(avgMax?.metric?.primary.value).toBe(5e10);
      expect(avgMax?.secondaryValue).toBeUndefined();
    });
  });

  describe("when the metrics have the blob data", () => {
    const METRICS: StatsSectionProps["metrics"] = {
      totalBlobs: 4,
      totalBlobBaseFee: BigInt(8192),
      totalBlobBaseFeeUsd: 40,
      totalBlobMaxFee: BigInt(24576),
      totalBlobUsageSize: BigInt(4096),
    };

    it("should show the average cost of a blob", () => {
      const costPerBlob = card(
        renderCards({ hasEthPrice: true, metrics: METRICS }),
        "Avg. Cost per Blob"
      );

      expect(costPerBlob?.metric?.primary.value).toBe(2048);
      expect(usd(costPerBlob)).toBe(10);
    });

    it("should show the cost of a KiB of blob data", () => {
      const costPerKib = card(
        renderCards({ hasEthPrice: true, metrics: METRICS }),
        "Avg. Cost per KiB"
      );

      expect(costPerKib?.metric?.primary.value).toBe(2048);
      expect(usd(costPerKib)).toBe(10);
    });

    it("should show the maximum blob fee as a multiple of the blob fee", () => {
      expect(
        card(renderCards({ metrics: METRICS }), "Blob Fee Headroom")?.metric
          ?.primary.value
      ).toBe(3);
    });
  });

  describe("when no blob fee is paid", () => {
    it("should show the blob fee headroom as not available", () => {
      expect(
        card(
          renderCards({
            metrics: {
              totalBlobBaseFee: BigInt(0),
              totalBlobMaxFee: BigInt(5),
            },
          }),
          "Blob Fee Headroom"
        )?.metric?.primary.value
      ).toBeNull();
    });
  });
});
