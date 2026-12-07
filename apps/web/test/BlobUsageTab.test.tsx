// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobUsageTab } from "~/components/Tabs/StatsTabs/BlobUsageTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";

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

beforeEach(() => {
  shown.cards = [];
});

describe("BlobUsageTab", () => {
  describe("when the stats have the usage size and the blob size", () => {
    it("should show the share of the blob size as the main value", () => {
      const metric = card("Blob Usage")?.metric;

      expect(metric?.primary).toMatchObject({ value: 25, type: "percentage" });
      expect(metric?.secondary).toBeUndefined();
    });

    it("should round the share to two decimals", () => {
      const metric = card("Blob Usage", {
        metrics: {
          totalBlobUsageSize: BigInt(1),
          totalBlobSize: BigInt(3),
        },
      })?.metric;

      expect(metric?.primary.value).toBe(33.33);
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
    it("should show that the share is unavailable", () => {
      const metric = card("Blob Usage", {
        metrics: { totalBlobUsageSize: BigInt(300) },
      })?.metric;

      expect(metric?.primary.value).toBeNull();
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the share", () => {
      const metric = card("Blob Usage", {
        metrics: undefined,
      })?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show no bar on the average usage size card", () => {
      expect(card("Avg. Blob Usage Size")?.footer).toBeUndefined();
    });
  });

  describe("when the tab is on a detail page", () => {
    it("should show a bar on the average usage size card", () => {
      expect(
        card("Avg. Blob Usage Size", { variant: "detail" })?.footer
      ).toBeTruthy();
    });
  });
});
