// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobsTab } from "~/components/Tabs/StatsTabs/BlobsTab";
import type { PeriodRangeBarProps } from "~/components/Tabs/StatsTabs/helpers/cards";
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

beforeEach(() => {
  shown.cards = [];
});

describe("BlobsTab", () => {
  describe("when the stats have the blob totals", () => {
    it("should show the total unique blobs", () => {
      expect(uniqueBlobsCard()?.metric?.primary.value).toBe(24);
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show the total unique blobs with no bar", () => {
      expect(
        uniqueBlobsCard({
          categorized: { datasets: DATASETS, isLoading: false },
        })?.footer
      ).toBeUndefined();
    });
  });

  describe("when a detail page has periods with unique blobs", () => {
    const categorized = { datasets: DATASETS, isLoading: false };

    it("should give the periods with the lowest and the highest unique blobs to the bar", () => {
      const { extremes } = uniqueBlobsBar({ categorized });

      expect(extremes?.min).toEqual({ value: 4, at: TIMESTAMPS[2] });
      expect(extremes?.max).toEqual({ value: 14, at: TIMESTAMPS[1] });
    });

    it("should give the average unique blobs of one period to the bar", () => {
      expect(uniqueBlobsBar({ categorized }).average).toBe(8);
    });

    it("should not use the current period", () => {
      const datasets = DATASETS.map((dataset) => ({
        ...dataset,
        currentPeriod: { timestamp: TIMESTAMPS[2] },
      })) as unknown as TimeseriesDataset[];
      const { average, extremes } = uniqueBlobsBar({
        categorized: { datasets, isLoading: false },
      });

      expect(extremes?.min).toEqual({ value: 6, at: TIMESTAMPS[0] });
      expect(average).toBe(10);
    });
  });

  describe("when the periods of a detail page are not loaded", () => {
    it("should load the bar", () => {
      expect(
        uniqueBlobsBar({ categorized: { isLoading: true } }).isLoading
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
