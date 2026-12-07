// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobUsageTab } from "~/components/Tabs/StatsTabs/BlobUsageTab";
import type {
  PeriodTotalUsageStats,
  PeriodUsageExtremes,
} from "~/components/Tabs/StatsTabs/helpers/usage";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const { shown, query } = vi.hoisted(() => ({
  shown: { cards: [] as MetricCardProps[] },
  query: {
    params: undefined as Record<string, unknown> | undefined,
    result: { data: undefined as unknown, isLoading: false },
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
vi.mock("~/hooks/useTimeseriesQuery", () => ({
  useTimeseriesQuery: (params: Record<string, unknown>) => {
    query.params = params;

    return query.result;
  },
}));
vi.mock("~/components/TimeseriesCharts/TotalBlobUsageSizeChart", () => ({
  TotalBlobUsageSizeChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/BlobUsageSizeDistributionChart", () => ({
  BlobUsageSizeDistributionChart: () => null,
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlobUsageSize: BigInt(300),
    totalBlobSize: BigInt(1200),
    avgBlobUsageSize: 75,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlobUsageTab {...PROPS} {...props} />));

  return shown.cards;
}

function card(name: string, props?: Partial<StatsSectionProps>) {
  return renderCards(props).find((c) => c.name === name);
}

function dataset(totalBlobs: number[], totalBlobUsageSize: string[]) {
  return {
    id: "global",
    granularity: "day",
    source: {
      timestamp: totalBlobs.map((_, i) => `2026-12-0${i + 1}T00:00:00.000Z`),
      totalBlobs,
      totalBlobUsageSize,
    },
  } as unknown as TimeseriesDataset;
}

type RangeProps = { extremes?: PeriodUsageExtremes; isLoading: boolean };

function rangeProps(props?: Partial<StatsSectionProps>) {
  const footer = card("Avg. Blob Usage Size", props)
    ?.footer as ReactElement<RangeProps>;

  return footer.props;
}

beforeEach(() => {
  shown.cards = [];
  query.params = undefined;
  query.result = { data: undefined, isLoading: false };
});

describe("BlobUsageTab", () => {
  describe("when the stats have the usage size and the blob size", () => {
    it("should show the usage size as the main value", () => {
      const metric = card("Blob Usage")?.metric;

      expect(metric?.primary).toMatchObject({
        value: BigInt(300),
        type: "bytes",
      });
    });

    it("should show the share of the blob size as the second value", () => {
      const metric = card("Blob Usage")?.metric;

      expect(metric?.secondary).toMatchObject({
        value: 25,
        type: "percentage",
        label: "of blob size",
      });
    });

    it("should round the share to two decimals", () => {
      const metric = card("Blob Usage", {
        metrics: {
          totalBlobUsageSize: BigInt(1),
          totalBlobSize: BigInt(3),
        },
      })?.metric;

      expect(metric?.secondary?.value).toBe(33.33);
    });

    it("should show a progress bar on the blob usage card", () => {
      expect(card("Blob Usage")?.footer).toBeTruthy();
    });

    it("should show only the size on the average usage size card", () => {
      const metric = card("Avg. Blob Usage Size")?.metric;

      expect(metric?.primary.value).toBe(75);
      expect(metric?.secondary).toBeUndefined();
    });
  });

  describe("when the stats have no blob size", () => {
    it("should show the usage size with no share", () => {
      const metric = card("Blob Usage", {
        metrics: { totalBlobUsageSize: BigInt(300) },
      })?.metric;

      expect(metric?.primary.value).toBe(BigInt(300));
      expect(metric?.secondary).toBeUndefined();
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the usage size", () => {
      const metric = card("Blob Usage", {
        metrics: undefined,
      })?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should get the daily usage of all time", () => {
      renderCards();

      expect(query.params).toMatchObject({
        metrics: ["totalBlobs", "totalBlobUsageSize", "totalBlobSize"],
        timeFrame: "All",
        granularity: "day",
        enabled: true,
      });
    });

    it("should use the all-time days for the range of the average", () => {
      query.result = {
        data: dataset([1, 1], ["100", "300"]),
        isLoading: false,
      };

      const { extremes } = rangeProps({
        categorized: {
          datasets: dataset([1, 1], ["10", "20"]),
          isLoading: false,
        },
      });

      expect(extremes?.min.value).toBe(100);
      expect(extremes?.max.value).toBe(300);
    });

    it("should use the all-time days for the range of the usage", () => {
      query.result = {
        data: dataset([1, 1], ["100", "300"]),
        isLoading: false,
      };

      const footer = card("Blob Usage")?.footer as ReactElement<{
        stats?: PeriodTotalUsageStats;
      }>;

      expect(footer.props.stats).toMatchObject({
        min: { value: 100 },
        max: { value: 300 },
        average: 200,
      });
    });

    it("should load the range while the all-time days load", () => {
      query.result = { data: undefined, isLoading: true };

      expect(rangeProps().isLoading).toBe(true);
    });
  });

  describe("when the tab is on a detail page", () => {
    it("should not get the all-time days", () => {
      renderCards({ variant: "detail" });

      expect(query.params?.enabled).toBe(false);
    });

    it("should use the periods of the time frame for the range", () => {
      const { extremes } = rangeProps({
        variant: "detail",
        categorized: {
          datasets: dataset([1, 1], ["10", "20"]),
          isLoading: false,
        },
      });

      expect(extremes?.min.value).toBe(10);
      expect(extremes?.max.value).toBe(20);
    });
  });
});
