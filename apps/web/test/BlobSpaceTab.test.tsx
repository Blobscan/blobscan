// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { BlobSpaceTab } from "~/components/Tabs/StatsTabs/BlobSpaceTab";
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
vi.mock("~/components/TimeseriesCharts/TotalBlocksChart", () => ({
  TotalBlocksChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/TotalBlobGasComparisonChart", () => ({
  TotalBlobGasComparisonChart: () => null,
}));
vi.mock("~/components/TimeseriesCharts/BlobSpaceUtilizationChart", () => ({
  BlobSpaceUtilizationChart: () => null,
}));

const PROPS: StatsSectionProps = {
  variant: "overview",
  metrics: {
    totalBlocks: 10,
    totalBlobGasUsed: BigInt(600),
    blobSpaceUtilization: 0.6,
    blobSpaceTargetUtilization: 1.2,
  },
  categorized: { isLoading: false },
  global: { isLoading: false },
  isFiltered: false,
};

function renderCards(props: Partial<StatsSectionProps> = {}) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlobSpaceTab {...PROPS} {...props} />));

  return shown.cards;
}

beforeEach(() => {
  shown.cards = [];
});

describe("BlobSpaceTab", () => {
  describe("when the stats have the blob space utilization", () => {
    it("should show it after the total blocks", () => {
      const cards = renderCards();
      const names = cards.map((c) => c.name);

      expect(names.indexOf("Blob Space Utilization")).toBe(
        names.indexOf("Total Blocks") + 1
      );
    });

    it("should show the blobs used in the short format of the bar", () => {
      const metric = renderCards({ gasPerBlob: BigInt(100) }).find(
        (c) => c.name === "Blob Space Utilization"
      )?.metric;

      expect(metric?.primary).toMatchObject({
        value: 6,
        numberFormatOpts: { notation: "compact" },
      });
      expect(metric?.primary.unit).toBeUndefined();
      expect(metric?.secondary).toBeUndefined();
    });

    it("should load the blobs used while the blob gas of a blob loads", () => {
      const metric = renderCards().find(
        (c) => c.name === "Blob Space Utilization"
      )?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });
});
