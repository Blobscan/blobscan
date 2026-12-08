// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { BlobSpaceTab } from "~/components/Tabs/StatsTabs/BlobSpaceTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const { shown } = vi.hoisted(() => ({
  shown: {
    cards: [] as MetricCardProps[],
    charts: [] as string[],
    utilization: undefined as TimeseriesChartProps["dataset"],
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
vi.mock("~/components/TimeseriesCharts/TotalBlocksChart", () => ({
  TotalBlocksChart: () => {
    shown.charts.push("TotalBlocksChart");

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/TotalBlobGasComparisonChart", () => ({
  TotalBlobGasComparisonChart: () => {
    shown.charts.push("TotalBlobGasComparisonChart");

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/BlobSpaceUtilizationChart", () => ({
  BlobSpaceUtilizationChart: (props: TimeseriesChartProps) => {
    shown.charts.push("BlobSpaceUtilizationChart");
    shown.utilization = props.dataset;

    return null;
  },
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

let container: HTMLDivElement;

function renderCards(props: Partial<StatsSectionProps> = {}) {
  container = document.createElement("div");
  const root = createRoot(container);

  act(() => root.render(<BlobSpaceTab {...PROPS} {...props} />));

  return shown.cards;
}

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";
const DAY_3 = "2026-12-03T00:00:00.000Z";

function dataset(
  id: TimeseriesDataset["id"],
  timestamps: string[],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: timestamps, ...columns },
  } as unknown as TimeseriesDataset;
}

// The blob space of the network: the limit and the target of each period.
const GLOBAL = dataset("global", [DAY_1, DAY_2], {
  totalBlobGasLimit: ["1000", "2000"],
  totalBlobGasTarget: ["500", "1000"],
});

/** A column of the dataset that the tab gives to the utilization chart. */
function utilizationColumn(
  categorized: TimeseriesDataset[],
  name: string
): unknown[] | undefined {
  renderCards({
    variant: "detail",
    page: "blob-space-utilization",
    isFiltered: true,
    categorized: { datasets: categorized, isLoading: false },
    global: { datasets: GLOBAL, isLoading: false },
  });

  const source = (shown.utilization as TimeseriesDataset | undefined)
    ?.source as unknown as Record<string, unknown[]> | undefined;

  return source?.[name];
}

beforeEach(() => {
  shown.cards = [];
  shown.charts = [];
  shown.utilization = undefined;
});

describe("BlobSpaceTab", () => {
  describe("when the overview shows the charts", () => {
    it("should show them in the order of the chart menu of the detail pages", () => {
      renderCards();

      expect(shown.charts).toEqual([
        "BlobSpaceUtilizationChart",
        "TotalBlocksChart",
        "TotalBlobGasComparisonChart",
      ]);
    });
  });

  describe("when the stats have the blob space utilization", () => {
    it("should show it first, before the cards with no bar", () => {
      expect(renderCards().map((c) => c.name)).toEqual([
        "Blob Space Utilization",
        "Total Blocks",
        "Total Gas Saved",
      ]);
    });

    it("should show it in a row of its own", () => {
      renderCards();

      const rowBreaks = container.querySelectorAll("[data-row-break]");

      expect(rowBreaks).toHaveLength(1);
      // Only the card of the utilization is before the row break.
      expect(rowBreaks[0]?.previousElementSibling?.previousElementSibling).toBe(
        null
      );
    });

    it("should show the blobs used as the main value, with no unit", () => {
      const metric = renderCards({ gasPerBlob: BigInt(100) }).find(
        (c) => c.name === "Blob Space Utilization"
      )?.metric;

      expect(metric?.primary).toEqual({ value: 6 });
      expect(metric?.secondary).toBeUndefined();
    });

    it("should load the blobs used while the blob gas of a blob loads", () => {
      const metric = renderCards().find(
        (c) => c.name === "Blob Space Utilization"
      )?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });

  describe("when no filter is set", () => {
    it("should give the global dataset to the utilization chart", () => {
      renderCards({ global: { datasets: GLOBAL, isLoading: false } });

      expect(shown.utilization).toBe(GLOBAL);
    });
  });

  describe("when a filter selects many rollups", () => {
    const SELECTION = [
      dataset("rollup-base", [DAY_1, DAY_2], {
        totalBlobGasUsed: ["200", "300"],
      }),
      dataset("rollup-optimism", [DAY_1, DAY_2], {
        totalBlobGasUsed: ["100", "200"],
      }),
    ];

    it("should add the blob gas used of the rollups", () => {
      expect(utilizationColumn(SELECTION, "totalBlobGasUsed")).toEqual([
        300, 500,
      ]);
    });

    it("should divide the blob gas used by the limit of the network", () => {
      expect(utilizationColumn(SELECTION, "blobSpaceUtilization")).toEqual([
        0.3, 0.25,
      ]);
    });

    it("should show the limit and the target of the network", () => {
      expect(utilizationColumn(SELECTION, "totalBlobGasLimit")).toEqual([
        1000, 2000,
      ]);
      expect(utilizationColumn(SELECTION, "totalBlobGasTarget")).toEqual([
        500, 1000,
      ]);
    });
  });

  describe("when the selection has other periods than the network", () => {
    it("should match the periods by their timestamp", () => {
      const selection = [
        dataset("rollup-base", [DAY_2], { totalBlobGasUsed: ["500"] }),
      ];

      expect(utilizationColumn(selection, "blobSpaceUtilization")).toEqual([
        0.25,
      ]);
    });
  });

  describe("when a period has no limit or no blob gas used", () => {
    it("should keep the utilization null", () => {
      const selection = [
        dataset("rollup-base", [DAY_1, DAY_3], {
          totalBlobGasUsed: [null, "100"],
        }),
      ];

      expect(utilizationColumn(selection, "blobSpaceUtilization")).toEqual([
        null,
        null,
      ]);
    });
  });
});
