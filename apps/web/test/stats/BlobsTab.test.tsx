// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricDistributionProps } from "~/components/Cards/MetricDistribution";
import { BlobsTab } from "~/components/Tabs/StatsTabs/BlobsTab";
import type { PeriodRangeBarProps } from "~/components/Tabs/StatsTabs/helpers/cards";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { renderInDocument } from "../helpers/render";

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
vi.mock("~/components/TimeseriesCharts/TotalDuplicatedBlobsChart", () => ({
  TotalDuplicatedBlobsChart: () => null,
}));
vi.mock("~/components/Tabs/StatsTabs/BlobsChart", () => ({
  BlobsChart: () => null,
  useBlobMetric: () => ({ metric: "blobs", setMetric: vi.fn() }),
  getBlobMetricQuery: () => ({}),
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: { totalBlobs: 30, totalUniqueBlobs: 24, totalBlobSize: BigInt(64) },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

const TIMESTAMPS = [
  new Date("2026-12-01T00:00:00Z"),
  new Date("2026-12-02T00:00:00Z"),
  new Date("2026-12-03T00:00:00Z"),
];

// Two rollups with the blobs and the unique blobs of three days. The totals
// of the days are 8, 20 and 5 blobs, and 6, 14 and 4 unique blobs.
const DATASETS = [
  {
    id: "rollup-base",
    granularity: "day",
    source: {
      timestamp: TIMESTAMPS,
      totalBlobs: [3, 14, 1],
      totalUniqueBlobs: [2, 10, 1],
    },
  },
  {
    id: "rollup-optimism",
    granularity: "day",
    source: {
      timestamp: TIMESTAMPS,
      totalBlobs: [5, 6, 4],
      totalUniqueBlobs: [4, 4, 3],
    },
  },
] as unknown as TimeseriesDataset[];

// The network. One blob first appears in transactions of the two rollups on
// day 2, so the global row has 13 and not 14.
const GLOBAL = {
  id: "global",
  granularity: "day",
  source: {
    timestamp: TIMESTAMPS,
    totalBlobs: [8, 20, 5],
    totalUniqueBlobs: [6, 13, 4],
  },
} as unknown as TimeseriesDataset;

const QUERIES = {
  categorized: { datasets: DATASETS, isLoading: false },
  global: { datasets: GLOBAL, isLoading: false },
};

/** Gives what a function component with no hooks shows. */
function shallowRender(element: ReactElement) {
  return (element.type as (props: unknown) => ReactElement | null)(
    element.props
  );
}

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlobsTab {...PROPS} {...props} />));

  return shown.cards;
}

function totalBlobsCard(props: Partial<StatsSectionProps> = {}) {
  return renderCards(props).find((c) => c.name === "Total Blobs");
}

function blobDuplicationBar(props: Partial<StatsSectionProps> = {}) {
  return shallowRender(totalBlobsCard(props)?.footer as ReactElement);
}

function duplicatedBlobsPageCards(props: Partial<StatsSectionProps> = {}) {
  return renderCards({
    variant: "detail",
    page: "total-duplicated-blobs",
    ...props,
  });
}

function avgBlobsCard(props: Partial<StatsSectionProps> = {}) {
  return renderCards({ variant: "detail", page: "blobs", ...props }).find(
    (c) => c.name === "Avg. Blobs"
  );
}

function avgBlobsBar(props: Partial<StatsSectionProps> = {}) {
  return (avgBlobsCard(props)?.footer as ReactElement<PeriodRangeBarProps>)
    .props;
}

let unmount: (() => void) | undefined;

/** Shows the bar of the card and gives the tooltip of one of its ends. */
async function barEndTooltip(
  name: string,
  props: Partial<StatsSectionProps> = {}
) {
  const rendered = renderInDocument(
    avgBlobsCard(props)?.footer as ReactElement
  );

  unmount = rendered.unmount;

  await act(async () =>
    rendered.container
      .querySelector<HTMLElement>(`button[aria-label="${name}"]`)
      ?.focus()
  );

  return document.querySelector('[role="tooltip"]')?.textContent;
}

beforeEach(() => {
  shown.cards = [];
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("BlobsTab", () => {
  describe("when the stats have the blob totals", () => {
    it("should show the total blobs", () => {
      expect(totalBlobsCard()?.metric?.primary.value).toBe(30);
    });

    it("should show the unique and the duplicated blobs in a distribution bar", () => {
      const bar = blobDuplicationBar() as ReactElement<MetricDistributionProps>;

      expect(bar.type).toBe(MetricDistribution);
      expect(bar.props.unit).toBe("blobs");
      expect(bar.props.parts.map(({ label, value }) => [label, value])).toEqual(
        [
          ["Unique", 24],
          ["Duplicated", 6],
        ]
      );
    });

    it("should describe the bar", () => {
      expect(totalBlobsCard()?.description).toContain(
        "The bar shows the unique blobs"
      );
    });

    it("should not show a card for the unique blobs", () => {
      expect(
        renderCards().find((c) => c.name === "Total Unique Blobs")
      ).toBeUndefined();
    });
  });

  describe("when the stats have more unique blobs than blobs", () => {
    const metrics = { totalBlobs: 3, totalUniqueBlobs: 4 };

    it("should show zero duplicated blobs", () => {
      const bar = blobDuplicationBar({
        metrics,
      }) as ReactElement<MetricDistributionProps>;

      expect(bar.props.parts[1]?.value).toBe(0);
    });

    it("should not show more unique blobs than blobs", () => {
      const bar = blobDuplicationBar({
        metrics,
      }) as ReactElement<MetricDistributionProps>;

      expect(bar.props.parts[0]?.value).toBe(3);
    });
  });

  describe("when the stats load", () => {
    it("should load the bar of the total blobs", () => {
      expect(blobDuplicationBar({ metrics: undefined })?.type).toBe(
        MetricDistributionSkeleton
      );
    });
  });

  describe("when the stats have no unique blobs", () => {
    it("should show no bar", () => {
      expect(blobDuplicationBar({ metrics: { totalBlobs: 30 } })).toBeNull();
    });
  });

  describe("when the stats have no blobs", () => {
    it("should show no bar", () => {
      expect(
        blobDuplicationBar({ metrics: { totalBlobs: 0, totalUniqueBlobs: 0 } })
      ).toBeNull();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show the total blobs one time", () => {
      expect(
        renderCards().filter((c) => c.name === "Total Blobs")
      ).toHaveLength(1);
    });

    it("should not show the average blobs", () => {
      expect(
        renderCards(QUERIES).find((c) => c.name === "Avg. Blobs")
      ).toBeUndefined();
    });
  });

  describe("when the tab is on the page of the duplicated blobs", () => {
    it("should show only the total blobs", () => {
      expect(duplicatedBlobsPageCards().map((c) => c.name)).toEqual([
        "Total Blobs",
      ]);
    });
  });

  describe("when a detail page has no filter", () => {
    it("should show the average blobs of one period", () => {
      expect(avgBlobsCard(QUERIES)?.metric?.primary.value).toBe(11);
    });

    it("should give the periods with the lowest and the highest blobs to the bar", () => {
      const { average, extremes } = avgBlobsBar(QUERIES);

      expect(average).toBe(11);
      expect(extremes?.min).toEqual({ value: 5, at: TIMESTAMPS[2] });
      expect(extremes?.max).toEqual({ value: 20, at: TIMESTAMPS[1] });
      expect(extremes?.granularity).toBe("day");
    });

    it("should not use the current period", () => {
      const global = {
        ...GLOBAL,
        currentPeriod: { timestamp: TIMESTAMPS[2] },
      } as unknown as TimeseriesDataset;
      const { average, extremes } = avgBlobsBar({
        ...QUERIES,
        global: { datasets: global, isLoading: false },
      });

      expect(extremes?.min).toEqual({ value: 8, at: TIMESTAMPS[0] });
      expect(average).toBe(14);
    });

    it("should show the periods of the ends in their tooltips", async () => {
      expect(await barEndTooltip("Lowest day", QUERIES)).toContain(
        "on Dec 3, 2026"
      );
      unmount?.();
      expect(await barEndTooltip("Highest day", QUERIES)).toContain(
        "on Dec 2, 2026"
      );
    });

    it("should not tell that a blob can be in two selected rows", () => {
      const card = totalBlobsCard({ variant: "detail", ...QUERIES });

      expect(card?.description).not.toContain("a unique blob in each of them");
    });
  });

  describe("when a detail page has a filter", () => {
    const filtered = { ...QUERIES, isFiltered: true };

    it("should add the blobs of the selected rows in each period", () => {
      const { average, extremes } = avgBlobsBar(filtered);

      expect(extremes?.min).toEqual({ value: 5, at: TIMESTAMPS[2] });
      expect(extremes?.max).toEqual({ value: 20, at: TIMESTAMPS[1] });
      expect(average).toBe(11);
    });

    it("should tell that a blob can be in two selected rows", () => {
      const card = totalBlobsCard({ variant: "detail", ...filtered });

      expect(card?.description).toContain("a unique blob in each of them");
    });
  });

  // The query of a selection has only the periods where the selection has a
  // row. Here the rollup has no row on day 2.
  describe("when the selection has no row in a period", () => {
    const datasets = [
      {
        id: "rollup-base",
        granularity: "day",
        source: {
          timestamp: [TIMESTAMPS[0], TIMESTAMPS[2]],
          totalBlobs: [2, 4],
        },
      },
    ] as unknown as TimeseriesDataset[];
    const filtered = {
      ...QUERIES,
      categorized: { datasets, isLoading: false },
      isFiltered: true,
    };

    it("should give zero blobs for that period", () => {
      const { extremes } = avgBlobsBar(filtered);

      expect(extremes?.min).toEqual({ value: 0, at: TIMESTAMPS[1] });
      expect(extremes?.max).toEqual({ value: 4, at: TIMESTAMPS[2] });
    });

    it("should divide the average by all the periods of the time frame", () => {
      expect(avgBlobsBar(filtered).average).toBe(2);
    });
  });

  describe("when the periods of a detail page are not loaded", () => {
    // A detail page has no metrics while a query of its periods loads.
    it("should load the average blobs while the network loads", () => {
      const card = avgBlobsCard({
        ...QUERIES,
        metrics: undefined,
        global: { isLoading: true },
      });

      expect(card?.metric?.primary.value).toBeUndefined();
    });

    it("should load the bar while the selection loads", () => {
      expect(
        avgBlobsBar({ ...QUERIES, categorized: { isLoading: true } }).isLoading
      ).toBe(true);
    });

    it("should load the bar while the network loads", () => {
      expect(
        avgBlobsBar({ ...QUERIES, global: { isLoading: true } }).isLoading
      ).toBe(true);
    });
  });

  describe("when a detail page has no periods", () => {
    it("should show that the average blobs are not available", () => {
      expect(avgBlobsCard()?.metric?.primary.value).toBeNull();
    });

    it("should give no values to the bar", () => {
      const { average, extremes } = avgBlobsBar();

      expect(average).toBeUndefined();
      expect(extremes).toBeUndefined();
    });
  });
});
