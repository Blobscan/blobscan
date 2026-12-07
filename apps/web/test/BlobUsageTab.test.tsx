// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobUsageTab } from "~/components/Tabs/StatsTabs/BlobUsageTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import { setupReducedMotionRoot } from "./helpers/reduced-motion-root";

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

const { container, render } = setupReducedMotionRoot();

// 4 blobs of 300 bytes. The average usage is 75 bytes, 25% of a blob.
const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlobUsageSize: BigInt(300),
    totalBlobSize: BigInt(1200),
    totalBlobs: 4,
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
    it("should show the usage size as the main value", () => {
      const metric = card("Total Blob Usage")?.metric;

      expect(metric?.primary).toMatchObject({
        value: BigInt(300),
        type: "bytes",
      });
    });

    it("should show no second value", () => {
      expect(card("Total Blob Usage")?.metric?.secondary).toBeUndefined();
    });

    it("should show the usage size in the byte unit of the bar", () => {
      const metric = card("Total Blob Usage", {
        metrics: {
          totalBlobUsageSize: BigInt(300),
          totalBlobSize: BigInt(3 * 1024 ** 3),
        },
      })?.metric;

      expect(metric?.primary.byteUnit).toBe("GiB");
    });

    it("should show a progress bar on the blob usage card", () => {
      expect(card("Total Blob Usage")?.footer).toBeTruthy();
    });

    it("should show only the size on the average usage size card", () => {
      const metric = card("Avg. Blob Usage")?.metric;

      expect(metric?.primary.value).toBe(75);
      expect(metric?.secondary).toBeUndefined();
    });

    it("should compare the average usage with the size of a blob", async () => {
      await render(card("Avg. Blob Usage")?.footer as ReactElement);

      const used = container.querySelector<HTMLElement>(
        '[aria-label="Average blob usage size"] button[aria-label="Used"]'
      );

      expect(used?.style.width).toBe("25%");
      expect(container.textContent).toContain("300 B");
    });
  });

  describe("when the stats have no blob size", () => {
    it("should show the usage size with no share", () => {
      const metric = card("Total Blob Usage", {
        metrics: { totalBlobUsageSize: BigInt(300) },
      })?.metric;

      expect(metric?.primary.value).toBe(BigInt(300));
      expect(metric?.secondary).toBeUndefined();
    });

    it("should show no bar on the average usage size card", async () => {
      await render(
        card("Avg. Blob Usage", { metrics: { avgBlobUsageSize: 75 } })
          ?.footer as ReactElement
      );

      expect(container.innerHTML).toBe("");
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the usage size", () => {
      const metric = card("Total Blob Usage", {
        metrics: undefined,
      })?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });
});
