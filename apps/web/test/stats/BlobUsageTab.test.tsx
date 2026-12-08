// @vitest-environment happy-dom
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { BlobUsageTab } from "~/components/Tabs/StatsTabs/BlobUsageTab";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { setupReducedMotionRoot } from "../helpers/reduced-motion-root";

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
vi.mock("~/components/TimeseriesCharts/TotalBlobUsageSizeChart", () => ({
  TotalBlobUsageSizeChart: () => {
    shown.charts.push("TotalBlobUsageSizeChart");

    return null;
  },
}));
vi.mock("~/components/TimeseriesCharts/BlobUsageSizeDistributionChart", () => ({
  BlobUsageSizeDistributionChart: () => {
    shown.charts.push("BlobUsageSizeDistributionChart");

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

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";
const DAY_3 = "2026-12-03T00:00:00.000Z";

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>,
  currentPeriod?: string
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    currentPeriod: currentPeriod
      ? { timestamp: new Date(currentPeriod) }
      : undefined,
    source: { timestamp: [DAY_1, DAY_2, DAY_3], ...columns },
  } as unknown as TimeseriesDataset;
}

/** Shows the average usage bar of a detail page with these datasets. */
async function renderDetailBar(datasets: TimeseriesDataset[]) {
  await render(
    card("Avg. Blob Usage", {
      variant: "detail",
      categorized: { datasets, isLoading: false },
    })?.footer as ReactElement
  );

  return container.textContent;
}

// The blob space of the network: the limit and the target of each period.
const GLOBAL = {
  id: "global",
  granularity: "day",
  source: {
    timestamp: [DAY_1, DAY_2],
    totalBlobGasLimit: ["1000", "2000"],
    totalBlobGasTarget: ["500", "1000"],
  },
} as unknown as TimeseriesDataset;

function selection(
  id: TimeseriesDataset["id"],
  timestamps: string[],
  totalBlobGasUsed: (string | null)[]
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: timestamps, totalBlobGasUsed },
  } as unknown as TimeseriesDataset;
}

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

  describe("when the tab is on a detail page", () => {
    // Two days of one blob each: 30 and 90 bytes.
    const DETAIL: Partial<StatsSectionProps> = {
      variant: "detail",
      categorized: {
        datasets: {
          id: "global",
          granularity: "day",
          source: {
            timestamp: ["2026-12-01T00:00:00.000Z", "2026-12-02T00:00:00.000Z"],
            totalBlobs: [1, 1],
            totalBlobUsageSize: ["30", "90"],
          },
        } as unknown as TimeseriesDataset,
        isLoading: false,
      },
    };

    it("should mark the lowest and the highest daily averages on the bar", async () => {
      await render(card("Avg. Blob Usage", DETAIL)?.footer as ReactElement);

      expect(container.textContent).toContain("Min 30 B");
      expect(container.textContent).toContain("Max 90 B");
    });

    it("should show the period of an average in the tooltip of its marker", async () => {
      await render(card("Avg. Blob Usage", DETAIL)?.footer as ReactElement);

      const max = [...container.querySelectorAll<HTMLElement>("button")].find(
        (b) => b.textContent?.startsWith("Max")
      );

      await act(async () => max?.focus());

      expect(document.querySelector('[role="tooltip"]')?.textContent).toBe(
        "Highest daily average90 bytes per blob (30%) on Dec 2, 2026"
      );
    });

    it("should show no markers when the lowest and the highest averages are the same", async () => {
      await render(
        card("Avg. Blob Usage", {
          variant: "detail",
          categorized: {
            datasets: {
              id: "global",
              granularity: "week",
              source: {
                timestamp: ["2026-11-30T00:00:00.000Z"],
                totalBlobs: [1],
                totalBlobUsageSize: ["30"],
              },
            } as unknown as TimeseriesDataset,
            isLoading: false,
          },
        })?.footer as ReactElement
      );

      expect(container.textContent).not.toContain("Min");
      expect(container.textContent).not.toContain("Max");
    });

    it("should load the bar while the periods load", async () => {
      await render(
        card("Avg. Blob Usage", {
          variant: "detail",
          categorized: { isLoading: true },
        })?.footer as ReactElement
      );

      expect(container.querySelector('[role="group"]')).toBeNull();
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show no markers on the average usage bar", async () => {
      await render(card("Avg. Blob Usage")?.footer as ReactElement);

      expect(container.textContent).not.toContain("Min");
      expect(container.textContent).not.toContain("Max");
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

  describe("when a filter selects many rollups", () => {
    it("should mark the averages of the selection in each period", async () => {
      // The averages of the selection are 200, 100 and 300 bytes.
      const text = await renderDetailBar([
        dataset("rollup-base", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["200", "100", "300"],
        }),
        dataset("rollup-arbitrum", {
          totalBlobs: [2, 1, 1],
          totalBlobUsageSize: ["600", "100", "300"],
        }),
      ]);

      expect(text).toContain("Min 100 B");
      expect(text).toContain("Max 300 B");
    });
  });

  describe("when a period has no blobs", () => {
    it("should not mark that period", async () => {
      const text = await renderDetailBar([
        dataset("global", {
          totalBlobs: [0, 2, 4],
          totalBlobUsageSize: ["0", "100", "400"],
        }),
      ]);

      expect(text).toContain("Min 50 B");
    });
  });

  describe("when the data has the current period", () => {
    it("should not mark the current period", async () => {
      const text = await renderDetailBar([
        dataset(
          "global",
          {
            totalBlobs: [2, 1, 1],
            totalBlobUsageSize: ["100", "300", "1"],
          },
          DAY_3
        ),
      ]);

      expect(text).toContain("Min 50 B");
      expect(text).toContain("Max 300 B");
    });
  });

  describe("when the tab is on the overview", () => {
    it("should show the four cards with a bar", () => {
      const cards = renderCards();

      expect(cards.map((c) => c.name)).toEqual([
        "Total Blob Usage",
        "Avg. Blob Usage",
        "Blob Usage Distribution",
        "Blob Space Utilization",
      ]);
      expect(cards.every((c) => c.footer !== undefined)).toBe(true);
    });

    it("should show two cards with a bar on each line", () => {
      const root = document.createElement("div");

      act(() => createRoot(root).render(<BlobUsageTab {...PROPS} />));

      const sizes = Array.from(root.querySelectorAll("[data-bar-card]")).map(
        (el) => el.getAttribute("data-line-size")
      );

      expect(sizes).toEqual(["2", "2", "2", "2"]);
    });

    it("should show the charts in the order of the chart menu of the detail pages", () => {
      renderCards();

      expect(shown.charts).toEqual([
        "TotalBlobUsageSizeChart",
        "BlobUsageSizeDistributionChart",
        "BlobSpaceUtilizationChart",
      ]);
    });
  });

  describe("when the stats have the blob gas used", () => {
    const metrics = { totalBlobGasUsed: BigInt(600) };

    it("should show the blobs used as the main value of the blob space, with no unit", () => {
      const metric = card("Blob Space Utilization", {
        metrics,
        gasPerBlob: BigInt(100),
      })?.metric;

      expect(metric?.primary).toEqual({ value: 6 });
      expect(metric?.secondary).toBeUndefined();
    });

    it("should load the blobs used while the blob gas of a blob loads", () => {
      const metric = card("Blob Space Utilization", { metrics })?.metric;

      expect(metric?.primary.value).toBeUndefined();
    });
  });

  describe("when the stats have no blob gas used", () => {
    it("should show the blob space as not available", () => {
      const metric = card("Blob Space Utilization", {
        metrics: {},
        gasPerBlob: BigInt(100),
      })?.metric;

      expect(metric?.primary.value).toBeNull();
    });
  });

  describe("when the stats have no usage size ranges", () => {
    it("should show the usage distribution as not available, with no bar", () => {
      const distribution = card("Blob Usage Distribution");

      expect(distribution?.metric?.primary.value).toBeNull();
      expect(distribution?.footer).toBeNull();
    });
  });

  describe("when the stats are not loaded", () => {
    it("should load the usage distribution", () => {
      const distribution = card("Blob Usage Distribution", {
        metrics: undefined,
      });

      expect(distribution?.metric).toBeUndefined();
      expect(distribution?.footer).toBeTruthy();
    });
  });

  describe("when no filter is set on the blob space utilization", () => {
    it("should give the global dataset to the utilization chart", () => {
      renderCards({ global: { datasets: GLOBAL, isLoading: false } });

      expect(shown.utilization).toBe(GLOBAL);
    });
  });

  describe("when a filter selects many rollups on the blob space utilization", () => {
    const SELECTION = [
      selection("rollup-base", [DAY_1, DAY_2], ["200", "300"]),
      selection("rollup-optimism", [DAY_1, DAY_2], ["100", "200"]),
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
      const datasets = [selection("rollup-base", [DAY_2], ["500"])];

      expect(utilizationColumn(datasets, "blobSpaceUtilization")).toEqual([
        0.25,
      ]);
    });
  });

  describe("when a period has no limit or no blob gas used", () => {
    it("should keep the utilization null", () => {
      const datasets = [
        selection("rollup-base", [DAY_1, DAY_3], [null, "100"]),
      ];

      expect(utilizationColumn(datasets, "blobSpaceUtilization")).toEqual([
        null,
        null,
      ]);
    });
  });
});
