// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { StatsChartPage } from "~/components/Tabs/StatsTabs/StatsChartPage";
import type { StatsSectionProps } from "~/components/Tabs/StatsTabs/types";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { StatPageName } from "~/routes";
import { getMenuItems, openMenu } from "../helpers/menu";
import { renderInDocument } from "../helpers/render";

type QueryParams = {
  categories?: string[];
  granularity?: string;
  enabled?: boolean;
};

const { shown, queries, network, selection } = vi.hoisted(() => ({
  network: { hasEthPrice: true },
  selection: { isFiltered: false },
  shown: {
    section: undefined as StatsSectionProps | undefined,
    showCategoryFilters: undefined as boolean | undefined,
    description: undefined as string | undefined,
  },
  queries: {
    categorized: undefined as unknown,
    global: undefined as unknown,
    calls: [] as QueryParams[],
  },
}));

// The test reads the props that the page gives to the section of the chart.
vi.mock("~/components/Tabs/StatsTabs/BlobsTab", () => ({
  BlobsTab: (props: StatsSectionProps) => {
    shown.section = props;

    return null;
  },
}));
vi.mock("~/components/Tabs/StatsTabs/BlobUsageTab", () => ({
  BlobUsageTab: () => null,
}));
vi.mock("~/components/Tabs/StatsTabs/BlocksTab", () => ({
  BlocksTab: (props: StatsSectionProps) => {
    shown.section = props;

    return null;
  },
}));
vi.mock("~/components/Tabs/StatsTabs/EthPriceTab", () => ({
  EthPriceTab: (props: StatsSectionProps) => {
    shown.section = props;

    return null;
  },
}));
// The categorized query has categories. The global query has none.
vi.mock("~/hooks/useTimeseriesQuery", () => ({
  useTimeseriesQuery: (params: QueryParams) => {
    queries.calls.push(params);

    return {
      data: params.categories ? queries.categorized : queries.global,
      isLoading: false,
      error: null,
    };
  },
}));
vi.mock("~/hooks/useUrlState", () => ({
  useUrlState: () => ({ state: {}, isReady: true }),
}));
vi.mock("~/hooks/useStatsFilters", () => ({
  useStatsFilters: () => ({
    filters: { categories: [], rollups: [] },
    isFiltered: selection.isFiltered,
  }),
}));
vi.mock("~/hooks/useChain", () => ({ useChain: () => undefined }));
vi.mock("~/hooks/useIsMainnet", () => ({
  useIsMainnet: () => network.hasEthPrice,
}));
vi.mock("~/hooks/useBlobParams", () => ({
  useBlobParams: () => ({ gasPerBlob: BigInt(131072) }),
}));
// The test reads if the page tells the control bar to show the filters.
vi.mock("~/components/ControlBars/TimeseriesControlBar", () => ({
  TimeseriesControlBar: ({
    showCategoryFilters,
  }: {
    showCategoryFilters?: boolean;
  }) => {
    shown.showCategoryFilters = showCategoryFilters;

    return null;
  },
}));
// The test reads the description that the page gives to the meta tags.
vi.mock("~/components/SeoMetaTags", () => ({
  SeoMetaTags: ({ description }: { description?: string }) => {
    shown.description = description;

    return null;
  },
}));

const DAY_1 = "2026-12-01T00:00:00.000Z";
const DAY_2 = "2026-12-02T00:00:00.000Z";

const USAGE_RANGES = {
  totalBlobsUsage0To25: [1, 1],
  totalBlobsUsage25To50: [1, 1],
  totalBlobsUsage50To75: [1, 1],
  totalBlobsUsage75To100: [1, 1],
};

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: [DAY_1, DAY_2], ...columns },
  } as unknown as TimeseriesDataset;
}

const GLOBAL = dataset("global", {
  totalBlocks: [10, 30],
  totalBlobGasPrice: ["100", "500"],
  totalBlobGasLimit: ["1000", "1400"],
  totalBlobGasTarget: ["500", "700"],
  maxBlobGasPrice: [7, 7],
  maxBlobGasPriceAt: ["2026-12-01T05:00:00.000Z", "2026-12-02T05:00:00.000Z"],
  minEthPrice: [3000, 2900],
  minEthPriceAt: [null, "2026-12-02T08:00:00.000Z"],
});

const BASE = dataset("rollup-base", {
  totalBlobs: [4, 4],
  totalTransactions: [2, 2],
  totalBlobGasUsed: ["300", "200"],
  totalBlobBaseFee: ["40", "40"],
  totalBlobUsageSize: ["800", "800"],
  ...USAGE_RANGES,
});

const ARBITRUM = dataset("rollup-arbitrum", {
  totalBlobs: [2, null],
  totalTransactions: [1, null],
  totalBlobGasUsed: ["100", null],
  totalBlobBaseFee: ["20", null],
  totalBlobUsageSize: ["400", null],
  totalBlobsUsage0To25: [1, null],
  totalBlobsUsage25To50: [1, null],
  totalBlobsUsage50To75: [0, null],
  totalBlobsUsage75To100: [0, null],
});

/** Shows a page and gives the card metrics that it gives to its section. */
function renderMetrics(
  page: StatPageName,
  categorized: unknown,
  global: unknown = GLOBAL
) {
  queries.categorized = categorized;
  queries.global = global;

  const root = createRoot(document.createElement("div"));

  act(() => root.render(<StatsChartPage page={page} />));

  return shown.section?.metrics;
}

let unmount: (() => void) | undefined;

/** Shows a page in the document and gives its breadcrumb title. */
function renderBreadcrumb(page: StatPageName) {
  const rendered = renderInDocument(<StatsChartPage page={page} />);

  unmount = rendered.unmount;

  return rendered.container.querySelector('nav[aria-label="Breadcrumb"]');
}

beforeEach(() => {
  shown.section = undefined;
  shown.showCategoryFilters = undefined;
  shown.description = undefined;
  queries.calls = [];
  network.hasEthPrice = true;
  selection.isFiltered = false;
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.unstubAllGlobals();
});

describe("StatsChartPage", () => {
  describe("when a query has no data", () => {
    it("should give no metrics", () => {
      expect(renderMetrics("blobs", undefined)).toBeUndefined();
      expect(renderMetrics("blobs", [BASE], null)).toBeUndefined();
    });
  });

  describe("when the selection has many datasets", () => {
    it("should add the values of all the periods of all the datasets", () => {
      const metrics = renderMetrics("blobs", [BASE, ARBITRUM]);

      expect(metrics?.totalBlobs).toBe(10);
      expect(metrics?.totalBlobGasUsed).toBe(BigInt(600));
      expect(metrics?.totalBlobsUsage0To25).toBe(3);
    });

    it("should compute the averages from the totals", () => {
      const metrics = renderMetrics("blobs", [BASE, ARBITRUM]);

      expect(metrics?.avgBlobBaseFee).toBe(20);
      expect(metrics?.avgBlobUsageSize).toBe(200);
    });
  });

  describe("when the categorized datasets have many rollups", () => {
    it("should give the time frame totals of each rollup", () => {
      renderMetrics("blobs", [BASE, ARBITRUM]);

      expect(
        shown.section?.dimensionMetrics?.map(({ id, metrics }) => [
          id,
          metrics.totalBlobBaseFee,
        ])
      ).toEqual([
        ["rollup-base", BigInt(80)],
        ["rollup-arbitrum", BigInt(20)],
      ]);
    });
  });

  describe("when the datasets load", () => {
    it("should give no metrics of each rollup", () => {
      renderMetrics("blobs", undefined);

      expect(shown.section?.dimensionMetrics).toBeUndefined();
    });
  });

  // One blob first appears in transactions of the two rollups on day 1, so
  // each rollup row counts it. The global row counts it one time.
  describe("when a blob first appears in two rollups", () => {
    const base = dataset("rollup-base", { totalUniqueBlobs: [3, 2] });
    const arbitrum = dataset("rollup-arbitrum", { totalUniqueBlobs: [2, 1] });
    const global = dataset("global", { totalUniqueBlobs: [4, 3] });

    it("should count the blob one time without a filter", () => {
      const metrics = renderMetrics("blobs", [base, arbitrum], global);

      expect(metrics?.totalUniqueBlobs).toBe(7);
    });

    it("should add the unique blobs of the selected rollups with a filter", () => {
      selection.isFiltered = true;

      const metrics = renderMetrics("blobs", [base, arbitrum], global);

      expect(metrics?.totalUniqueBlobs).toBe(8);
    });
  });

  describe("when the global dataset has the network metrics", () => {
    it("should add the network totals", () => {
      expect(renderMetrics("blobs", [BASE])?.totalBlocks).toBe(40);
    });

    it("should compute the average blob gas price per block", () => {
      expect(renderMetrics("blobs", [BASE])?.avgBlobGasPrice).toBe(15);
    });

    it("should compute the utilization of the network blob space", () => {
      const metrics = renderMetrics("blobs", [BASE]);

      expect(metrics?.blobSpaceUtilization).toBeCloseTo(500 / 2400);
      expect(metrics?.blobSpaceTargetUtilization).toBeCloseTo(500 / 1200);
    });
  });

  describe("when many periods have the max. value", () => {
    it("should give the date of the first period", () => {
      const metrics = renderMetrics("blobs", [BASE]);

      expect(metrics?.maxBlobGasPrice).toBe(BigInt(7));
      expect(metrics?.maxBlobGasPriceAt).toEqual(
        new Date("2026-12-01T05:00:00.000Z")
      );
    });
  });

  describe("when the min. value is in a later period", () => {
    it("should give the value and the date of that period", () => {
      const metrics = renderMetrics("blobs", [BASE]);

      expect(metrics?.minEthPrice).toBe(2900);
      expect(metrics?.minEthPriceAt).toEqual(
        new Date("2026-12-02T08:00:00.000Z")
      );
    });
  });

  describe("when a period has blobs but no usage ranges", () => {
    it("should not give the usage ranges", () => {
      const incomplete = dataset("rollup-base", {
        totalBlobs: [4, 4],
        ...USAGE_RANGES,
        totalBlobsUsage0To25: [1, null],
      });

      expect(
        renderMetrics("blobs", [incomplete])?.totalBlobsUsage0To25
      ).toBeUndefined();
    });
  });

  describe("when all the periods have the number of all the blocks", () => {
    it("should add the blocks of all the periods", () => {
      const global = dataset("global", {
        totalBlocks: [10, 30],
        totalChainBlocks: [50, 50],
      });

      expect(renderMetrics("blobs", [BASE], global)?.totalChainBlocks).toBe(
        100
      );
    });
  });

  describe("when a period has blocks with blobs but no number of all the blocks", () => {
    it("should not give a partial number of all the blocks", () => {
      const global = dataset("global", {
        totalBlocks: [10, 30],
        totalChainBlocks: [50, null],
      });
      const metrics = renderMetrics("blobs", [BASE], global);

      expect(metrics?.totalChainBlocks).toBeUndefined();
      expect(metrics?.totalBlocks).toBe(40);
    });
  });

  describe("when the page shows a categorized chart", () => {
    it("should use the same granularity for the two queries", () => {
      renderMetrics("blobs", [BASE]);

      const [categorized, global] = queries.calls;

      expect(categorized?.granularity).toBeDefined();
      expect(global?.granularity).toBe(categorized?.granularity);
    });
  });

  describe("when the filters change the chart of the page", () => {
    it("should show the category and rollup filters", () => {
      renderMetrics("blobs", [BASE]);

      expect(shown.showCategoryFilters).toBe(true);
    });
  });

  describe("when the page hides the filters", () => {
    it("should not show the category and rollup filters", () => {
      renderMetrics("total-blocks", [BASE]);

      expect(shown.showCategoryFilters).toBe(false);
    });

    it("should ignore a filter of the URL", () => {
      selection.isFiltered = true;

      renderMetrics("total-blocks", [BASE]);

      expect(shown.section?.isFiltered).toBe(false);
      expect(queries.calls.find((q) => q.categories)?.categories).toEqual([
        "other",
      ]);
    });
  });

  describe("when the page shows a network-wide chart", () => {
    it("should not send the categorized query", () => {
      renderMetrics("eth-price", undefined);

      expect(queries.calls.find((q) => q.categories)?.enabled).toBe(false);
    });

    it("should give the metrics of the global dataset", () => {
      expect(renderMetrics("eth-price", undefined)?.minEthPrice).toBe(2900);
    });
  });
});

describe("StatsChartPage description", () => {
  describe("when the page shows the Blobs chart", () => {
    it("should name the unique blobs in the meta description", () => {
      renderMetrics("blobs", [BASE]);

      expect(shown.description).toContain("the number of unique blobs");
    });
  });
});

describe("StatsChartPage breadcrumb", () => {
  describe("when the page shows a chart of a section", () => {
    it("should show the name of the chart", () => {
      expect(
        renderBreadcrumb("blob-space-utilization")?.querySelector(
          '[aria-current="page"]'
        )?.textContent
      ).toBe("Blob Space Utilization");
    });

    it("should link Stats to the tab of the section", () => {
      expect(
        renderBreadcrumb("blob-space-utilization")
          ?.querySelector("a")
          ?.getAttribute("href")
      ).toBe("/stats?tab=usage");
    });

    it("should list the charts of the section in the order of the tab", async () => {
      await openMenu(
        renderBreadcrumb("blob-space-utilization")?.querySelector<HTMLElement>(
          'button[aria-label="Blob Usage Charts"]'
        )
      );

      expect(
        getMenuItems().map((item) => [
          item.textContent,
          item.getAttribute("href"),
          item.getAttribute("aria-current"),
        ])
      ).toEqual([
        ["Blob Usage", "/stats/total-blob-usage-size", null],
        [
          "Blob Usage Distribution",
          "/stats/blob-usage-size-distribution",
          null,
        ],
        ["Blob Space Utilization", "/stats/blob-space-utilization", "page"],
      ]);
    });
  });

  describe("when the section has one chart", () => {
    it("should not show the chart menu", () => {
      expect(renderBreadcrumb("blobs")?.querySelector("button")).toBeNull();
    });
  });

  describe("when the network has no ETH price", () => {
    it("should link Stats to the stats page with no tab", () => {
      network.hasEthPrice = false;

      expect(
        renderBreadcrumb("eth-price")?.querySelector("a")?.getAttribute("href")
      ).toBe("/stats");
    });
  });
});

describe("StatsChartPage with execution fees", () => {
  describe("when all the periods have execution fee data", () => {
    it("should add the execution fees of all the datasets", () => {
      const metrics = renderMetrics("blobs", [
        dataset("rollup-base", {
          totalTransactions: [2, 2],
          totalExecutionBaseFee: ["30", "10"],
          totalPriorityFee: ["5", "5"],
          totalExecutionBaseFeeUsd: [3, 1],
        }),
        dataset("rollup-arbitrum", {
          totalTransactions: [1, 0],
          totalExecutionBaseFee: ["20", null],
          totalPriorityFee: ["1", null],
          totalExecutionBaseFeeUsd: [2, null],
        }),
      ]);

      expect(metrics?.totalExecutionBaseFee).toBe(BigInt(60));
      expect(metrics?.totalPriorityFee).toBe(BigInt(11));
      expect(metrics?.totalExecutionBaseFeeUsd).toBe(6);
    });
  });

  describe("when a period has transactions but no execution fee data", () => {
    it("should not give a partial sum", () => {
      const metrics = renderMetrics("blobs", [
        dataset("rollup-base", {
          totalTransactions: [2, 2],
          totalExecutionBaseFee: ["30", null],
          totalPriorityFee: ["5", null],
          totalExecutionBaseFeeUsd: [3, null],
        }),
      ]);

      expect(metrics?.totalExecutionBaseFee).toBeUndefined();
      expect(metrics?.totalPriorityFee).toBeUndefined();
      expect(metrics?.totalExecutionBaseFeeUsd).toBeUndefined();
    });
  });
});
