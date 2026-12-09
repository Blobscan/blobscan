// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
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

// Two rollups with the unique blobs of three days. The totals of the days
// are 6, 14 and 4.
const DATASETS = [
  {
    id: "rollup-base",
    granularity: "day",
    source: { timestamp: TIMESTAMPS, totalUniqueBlobs: [2, 10, 1] },
  },
  {
    id: "rollup-optimism",
    granularity: "day",
    source: { timestamp: TIMESTAMPS, totalUniqueBlobs: [4, 4, 3] },
  },
] as unknown as TimeseriesDataset[];

// The network. One blob first appears in transactions of the two rollups on
// day 2, so the global row has 13 and not 14.
const GLOBAL = {
  id: "global",
  granularity: "day",
  source: { timestamp: TIMESTAMPS, totalUniqueBlobs: [6, 13, 4] },
} as unknown as TimeseriesDataset;

const QUERIES = {
  categorized: { datasets: DATASETS, isLoading: false },
  global: { datasets: GLOBAL, isLoading: false },
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlobsTab {...PROPS} {...props} />));

  return shown.cards;
}

function uniqueBlobsCard(props: Partial<StatsSectionProps> = {}) {
  return renderCards(props).find((c) => c.name === "Total Unique Blobs");
}

function uniqueBlobsBar(props: Partial<StatsSectionProps> = {}) {
  return (
    uniqueBlobsCard({ variant: "detail", page: "blobs", ...props })
      ?.footer as ReactElement<PeriodRangeBarProps>
  ).props;
}

let unmount: (() => void) | undefined;

/** Shows the bar of the card and gives the tooltip of one of its ends. */
async function barEndTooltip(
  name: string,
  props: Partial<StatsSectionProps> = {}
) {
  const footer = uniqueBlobsCard({ variant: "detail", page: "blobs", ...props })
    ?.footer as ReactElement;
  const rendered = renderInDocument(footer);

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
    it("should show the total unique blobs", () => {
      expect(uniqueBlobsCard()?.metric?.primary.value).toBe(24);
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show the total unique blobs with no bar", () => {
      expect(uniqueBlobsCard(QUERIES)?.footer).toBeUndefined();
    });

    it("should describe only the unique blobs", () => {
      expect(uniqueBlobsCard(QUERIES)?.description).not.toContain("bar");
    });
  });

  describe("when a detail page has no filter", () => {
    it("should give the periods of the network to the bar", () => {
      const { extremes } = uniqueBlobsBar(QUERIES);

      expect(extremes?.min).toEqual({ value: 4, at: TIMESTAMPS[2] });
      expect(extremes?.max).toEqual({ value: 13, at: TIMESTAMPS[1] });
      expect(extremes?.granularity).toBe("day");
    });

    it("should give the average unique blobs of one period to the bar", () => {
      expect(uniqueBlobsBar(QUERIES).average).toBeCloseTo(23 / 3);
    });

    it("should not use the current period", () => {
      const global = {
        ...GLOBAL,
        currentPeriod: { timestamp: TIMESTAMPS[2] },
      } as unknown as TimeseriesDataset;
      const { average, extremes } = uniqueBlobsBar({
        ...QUERIES,
        global: { datasets: global, isLoading: false },
      });

      expect(extremes?.min).toEqual({ value: 6, at: TIMESTAMPS[0] });
      expect(average).toBe(9.5);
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

    it("should describe the bar", () => {
      const card = uniqueBlobsCard({ variant: "detail", ...QUERIES });

      expect(card?.description).toContain("The bar shows the periods");
      expect(card?.description).not.toContain("counted in each of them");
    });
  });

  describe("when a detail page has a filter", () => {
    const filtered = { ...QUERIES, isFiltered: true };

    it("should add the unique blobs of the selected rows in each period", () => {
      const { average, extremes } = uniqueBlobsBar(filtered);

      expect(extremes?.min).toEqual({ value: 4, at: TIMESTAMPS[2] });
      expect(extremes?.max).toEqual({ value: 14, at: TIMESTAMPS[1] });
      expect(average).toBe(8);
    });

    it("should tell that a blob can be in two selected rows", () => {
      const card = uniqueBlobsCard({ variant: "detail", ...filtered });

      expect(card?.description).toContain("counted in each of them");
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
          totalUniqueBlobs: [2, 4],
        },
      },
    ] as unknown as TimeseriesDataset[];
    const filtered = {
      ...QUERIES,
      categorized: { datasets, isLoading: false },
      isFiltered: true,
    };

    it("should give zero unique blobs for that period", () => {
      const { extremes } = uniqueBlobsBar(filtered);

      expect(extremes?.min).toEqual({ value: 0, at: TIMESTAMPS[1] });
      expect(extremes?.max).toEqual({ value: 4, at: TIMESTAMPS[2] });
    });

    it("should divide the average by all the periods of the time frame", () => {
      expect(uniqueBlobsBar(filtered).average).toBe(2);
    });
  });

  describe("when the periods of a detail page are not loaded", () => {
    it("should load the bar while the selection loads", () => {
      expect(
        uniqueBlobsBar({ ...QUERIES, categorized: { isLoading: true } })
          .isLoading
      ).toBe(true);
    });

    it("should load the bar while the network loads", () => {
      expect(
        uniqueBlobsBar({ ...QUERIES, global: { isLoading: true } }).isLoading
      ).toBe(true);
    });
  });

  describe("when a detail page has no periods", () => {
    it("should give no values to the bar", () => {
      const { average, extremes } = uniqueBlobsBar();

      expect(average).toBeUndefined();
      expect(extremes).toBeUndefined();
    });
  });
});
