// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Fork } from "@blobscan/chains";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import type { MetricDistributionProps } from "~/components/Cards/MetricDistribution";
import type { MetricRangeBarProps } from "~/components/Cards/MetricRangeBar";
import type { TimeseriesChartBaseProps } from "~/components/Charts/TimeseriesChartBase";
import { BlocksTab } from "~/components/Tabs/StatsTabs/BlocksTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

type ChartProps = TimeseriesChartBaseProps &
  Pick<StatsSectionProps, "markers" | "gasPerBlob">;

const { shown } = vi.hoisted(() => ({
  shown: {
    cards: [] as MetricCardProps[],
    bars: [] as MetricRangeBarProps[],
    distributions: [] as MetricDistributionProps[],
    charts: [] as ChartProps[],
  },
}));

// The test reads the props that the tab gives to each card and to each range
// bar. ECharts does not draw in happy-dom, so the charts show nothing.
vi.mock("~/components/Cards/MetricCard", () => ({
  MetricCard: (props: MetricCardProps) => {
    shown.cards.push(props);

    return <>{props.footer}</>;
  },
}));
vi.mock("~/components/Cards/MetricRangeBar", () => ({
  MetricRangeBar: (props: MetricRangeBarProps) => {
    shown.bars.push(props);

    return null;
  },
}));
vi.mock("~/components/Cards/MetricDistribution", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MetricDistribution: (props: MetricDistributionProps) => {
    shown.distributions.push(props);

    return null;
  },
}));
vi.mock("~/components/Charts/TimeseriesChartBase", () => ({
  TimeseriesChartBase: (props: ChartProps) => {
    shown.charts.push(props);

    return null;
  },
}));

const GAS_PER_BLOB = 131_072;

function fork(activationDate: string, maxBlobsPerBlock: number) {
  return {
    activationDate: new Date(activationDate),
    blobParams: { maxBlobsPerBlock },
  } as unknown as Fork;
}

// A fork changes the blob limit from 9 to 15 blobs on the third day of
// DATASET. The last fork is not active yet.
const FORKS = [
  fork("2025-05-07T00:00:00.000Z", 9),
  fork("2026-12-03T00:00:00.000Z", 15),
  fork("2999-01-01T00:00:00.000Z", 21),
];

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlocks: 10,
    totalChainBlocks: 40,
    totalBlobs: 100,
    totalTransactions: 20,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  gasPerBlob: BigInt(GAS_PER_BLOB),
  forks: FORKS,
  isFiltered: false,
};

// Three closed days and the current day. The second day has no number of
// blocks.
const DATASET = {
  id: "global",
  granularity: "day",
  currentPeriod: { timestamp: "2026-12-04T00:00:00.000Z" },
  source: {
    timestamp: [
      "2026-12-01T00:00:00.000Z",
      "2026-12-02T00:00:00.000Z",
      "2026-12-03T00:00:00.000Z",
      "2026-12-04T00:00:00.000Z",
    ],
    totalChainBlocks: [10, null, 10, 10],
    totalBlocks: [5, null, 5, 10],
    totalBlobs: [20, 500, 60, 10],
    totalTransactions: [10, 500, 5, 30],
  },
} as unknown as TimeseriesDataset;

const GLOBAL = { datasets: DATASET, isLoading: false };

const BLOBS_PAGE: Partial<StatsSectionProps> = {
  variant: "detail",
  page: "avg-blobs-per-block",
  global: GLOBAL,
};

const BLOB_TXS_PAGE: Partial<StatsSectionProps> = {
  ...BLOBS_PAGE,
  page: "avg-blob-txs-per-block",
};

function render(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlocksTab {...PROPS} {...props} />));

  return shown;
}

function renderCards(props: Partial<StatsSectionProps> = {}) {
  return render(props).cards;
}

function renderCard(name: string, props: Partial<StatsSectionProps> = {}) {
  return renderCards(props).find((card) => card.name === name);
}

const TOTAL = "Total Blocks";
const BLOB_BLOCKS = "Blocks with Blobs";

const FORK_MARKERS = [
  { label: "BPO1", date: new Date("2026-12-03T00:00:00.000Z") },
];

function renderChart(title: string, props: Partial<StatsSectionProps> = {}) {
  return render(props).charts.find((chart) => chart.title === title);
}
const BLOBS = "Avg. Blobs per Block";
const BLOB_TXS = "Avg. Blob Txs per Block";

beforeEach(() => {
  shown.cards = [];
  shown.bars = [];
  shown.distributions = [];
  shown.charts = [];
});

describe("BlocksTab", () => {
  describe("when the stats have the number of blocks", () => {
    it("should show the cards with a bar first", () => {
      expect(renderCards().map((c) => c.name)).toEqual([
        TOTAL,
        BLOBS,
        BLOB_TXS,
      ]);
    });

    it("should show all the blocks, with or without blobs", () => {
      expect(renderCard(TOTAL)?.metric?.primary.value).toBe(40);
    });

    it("should show a bar with the blocks with blobs and without blobs", () => {
      const [bar] = render().distributions;

      expect(bar?.parts.map(({ label, value }) => [label, value])).toEqual([
        ["With Blobs", 10],
        ["Without Blobs", 30],
      ]);
    });

    it("should show the amounts, not the shares, in the legend of the bar", () => {
      const [bar] = render().distributions;

      expect(bar?.parts.map((part) => part.legendValue)).toEqual(["10", "30"]);
    });

    it("should stack the blocks without blobs on the blocks with blobs", () => {
      const chart = renderChart("Blocks");

      expect(chart?.timeseries?.map((s) => [s.metric, s.stack])).toEqual([
        ["totalBlocks", "total"],
        ["blocksWithoutBlobs", "total"],
      ]);
    });
  });

  describe("when the tab shows the blocks chart", () => {
    it("should take the total of the tooltip from the number of all the blocks", () => {
      expect(renderChart("Blocks")?.tooltipOpts).toMatchObject({
        displayTotal: true,
        totalColumn: "totalChainBlocks",
      });
    });
  });

  describe("when the tab shows the blobs per block chart", () => {
    it("should show the average and the target of the protocol", () => {
      expect(renderChart(BLOBS)?.timeseries?.map((s) => s.metric)).toEqual([
        "blobsPerBlock",
        "targetBlobsPerBlock",
      ]);
    });
  });

  describe("when the tab has the blob gas of one blob", () => {
    it("should give it to the blobs per block chart, for the target", () => {
      expect(renderChart(BLOBS)?.gasPerBlob).toBe(BigInt(GAS_PER_BLOB));
    });
  });

  describe("when the stats have no number of all the blocks", () => {
    it("should show only the blocks with blobs, with no bar", () => {
      const { cards, distributions } = render({
        metrics: { totalBlocks: 10 },
      });

      expect(cards[0]?.name).toBe(BLOB_BLOCKS);
      expect(cards[0]?.metric?.primary.value).toBe(10);
      expect(distributions).toEqual([]);
    });
  });

  describe("when a detail page has the fork activations", () => {
    it("should mark them on the blobs per block chart", () => {
      expect(
        renderChart(BLOBS, { ...BLOBS_PAGE, markers: FORK_MARKERS })?.markers
      ).toEqual(FORK_MARKERS);
    });

    it("should not mark them on the blob transactions per block chart", () => {
      expect(
        renderChart(BLOB_TXS, { ...BLOB_TXS_PAGE, markers: FORK_MARKERS })
          ?.markers
      ).toBeUndefined();
    });
  });

  describe("when the overview has the fork activations", () => {
    it("should mark them on the blobs per block chart", () => {
      expect(renderChart(BLOBS, { markers: FORK_MARKERS })?.markers).toEqual(
        FORK_MARKERS
      );
    });

    it("should not mark them on the other charts", () => {
      const { charts } = render({ markers: FORK_MARKERS });

      expect(
        charts.filter((c) => c.title !== BLOBS).map((c) => c.markers)
      ).toEqual([undefined, undefined]);
    });
  });

  describe("when the overview has the all-time totals", () => {
    it("should divide the blobs by all the blocks of the chain", () => {
      expect(renderCard(BLOBS)?.metric?.primary.value).toBe(2.5);
    });

    it("should divide the blob transactions by the blocks with blobs", () => {
      expect(renderCard(BLOB_TXS)?.metric?.primary.value).toBe(2);
    });
  });

  describe("when the overview has the forks of the chain", () => {
    it("should show the blobs from 0 to the highest limit, with no markers", () => {
      const [bar] = render().bars;

      expect(bar?.value).toBe(2.5);
      expect(bar?.range.min.value).toBe(0);
      expect(bar?.range.max.value).toBe(15);
      expect(bar?.markers).toBeUndefined();
    });

    it("should show the blob transactions from 1 to the highest limit, with no markers", () => {
      const [, bar] = render().bars;

      expect(bar?.value).toBe(2);
      expect(bar?.range.min.value).toBe(1);
      expect(bar?.range.max.value).toBe(15);
      expect(bar?.markers).toBeUndefined();
    });
  });

  describe("when the network has no chain config", () => {
    it("should show no range bars", () => {
      expect(render({ forks: undefined }).bars).toEqual([]);
    });
  });

  describe("when the chart of the overview loads", () => {
    it("should show the range bars of the all-time averages", () => {
      const { bars } = render({ global: { isLoading: true } });

      expect(bars.map((bar) => bar.value)).toEqual([2.5, 2]);
    });
  });

  describe("when a fork activates in the middle of the last period", () => {
    it("should end the bar at the blob limit of that fork", () => {
      const forks = [
        ...FORKS.slice(0, 2),
        fork("2026-12-04T12:00:00.000Z", 21),
      ];
      const [bar] = render({ ...BLOBS_PAGE, forks }).bars;

      expect(bar?.range.max.value).toBe(21);
    });
  });

  describe("when a fork ends before the time frame of a detail page", () => {
    it("should not use the blob limit of that fork", () => {
      const forks = [
        fork("2025-05-07T00:00:00.000Z", 30),
        fork("2026-11-01T00:00:00.000Z", 15),
      ];
      const [bar] = render({ ...BLOBS_PAGE, forks }).bars;

      expect(bar?.range.max.value).toBe(15);
    });
  });

  describe("when the overview has no number of blocks for the averages", () => {
    it("should show the averages as not available", () => {
      const cards = renderCards({ metrics: { totalBlobs: 100 } });

      expect(cards.map((c) => c.metric?.primary.value)).toEqual([
        null,
        null,
        null,
      ]);
    });
  });

  describe("when a detail page shows the blobs per block", () => {
    it("should show only the card of the page", () => {
      expect(renderCards(BLOBS_PAGE).map((c) => c.name)).toEqual([BLOBS]);
    });

    it("should not use a period that has no number of blocks", () => {
      // (20 + 60 + 10) blobs in (10 + 10 + 10) blocks.
      expect(renderCards(BLOBS_PAGE)[0]?.metric?.primary.value).toBe(3);
    });

    it("should show a bar from 0 to the highest blob limit of the time frame", () => {
      const [bar] = render(BLOBS_PAGE).bars;

      expect(bar?.value).toBe(3);
      expect(bar?.range.min.value).toBe(0);
      expect(bar?.range.max.value).toBe(15);
    });

    it("should mark the lowest and the highest averages of a closed period", () => {
      const [bar] = render(BLOBS_PAGE).bars;

      expect(bar?.markers?.map(({ label, value }) => [label, value])).toEqual([
        ["Min avg", 2],
        ["Max avg", 6],
      ]);
    });
  });

  describe("when a detail page shows the blob transactions per block", () => {
    it("should show only the card of the page", () => {
      expect(renderCards(BLOB_TXS_PAGE).map((c) => c.name)).toEqual([BLOB_TXS]);
    });

    it("should show the average of the blocks with blobs", () => {
      // (10 + 5 + 30) blob transactions in (5 + 5 + 10) blocks.
      expect(renderCards(BLOB_TXS_PAGE)[0]?.metric?.primary.value).toBe(2.25);
    });

    it("should show a bar from 1 to the highest blob limit of the time frame", () => {
      const [bar] = render(BLOB_TXS_PAGE).bars;

      expect(bar?.value).toBe(2.25);
      expect(bar?.range.min.value).toBe(1);
      expect(bar?.range.max.value).toBe(15);
    });

    it("should mark the lowest and the highest averages of a closed period", () => {
      const [bar] = render(BLOB_TXS_PAGE).bars;

      expect(bar?.markers?.map(({ label, value }) => [label, value])).toEqual([
        ["Min avg", 1],
        ["Max avg", 2],
      ]);
    });
  });

  describe("when the chart of a detail page loads", () => {
    it("should load the average and show no range bar", () => {
      const { cards, bars } = render({
        ...BLOB_TXS_PAGE,
        // A detail page has no metrics while its datasets load.
        metrics: undefined,
        global: { isLoading: true },
      });

      expect(cards[0]?.metric?.primary.value).toBeUndefined();
      expect(bars).toEqual([]);
    });
  });

  describe("when the stats have no number of blocks with blobs", () => {
    it("should show the blocks with blobs as not available", () => {
      expect(
        renderCard(BLOB_BLOCKS, { metrics: {} })?.metric?.primary.value
      ).toBeNull();
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the total blocks", () => {
      expect(
        renderCard(TOTAL, { metrics: undefined })?.metric?.primary.value
      ).toBeUndefined();
    });
  });

  describe("when a filter is set", () => {
    it("should mark the card as network-wide", () => {
      expect(renderCard(TOTAL, { isFiltered: true })?.badge).toBeTruthy();
    });
  });

  describe("when no filter is set", () => {
    it("should not mark the card", () => {
      expect(renderCard(TOTAL)?.badge).toBeUndefined();
    });
  });
});
