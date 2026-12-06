// @vitest-environment happy-dom
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ChartBaseProps } from "~/components/Charts/ChartBase";
import { BlobBaseFeesChart } from "~/components/TimeseriesCharts/BlobBaseFeesChart";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";

const { chartBase } = vi.hoisted(() => ({
  chartBase: { props: undefined as ChartBaseProps | undefined },
}));

// ECharts does not draw in happy-dom. The test reads the props of the chart.
vi.mock("~/components/Charts/ChartBase", () => ({
  ChartBase: (props: ChartBaseProps) => {
    chartBase.props = props;

    return null;
  },
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

const TIMESTAMPS = [new Date("2026-12-01"), new Date("2026-12-02")];

function dataset(
  id: TimeseriesDataset["id"],
  columns: Record<string, (string | number | null)[]>
): TimeseriesDataset {
  return {
    id,
    granularity: "day",
    source: { timestamp: TIMESTAMPS, ...columns },
  } as unknown as TimeseriesDataset;
}

function renderChart(datasets: TimeseriesDataset[]) {
  const root = createRoot(document.createElement("div"));

  act(() => root.render(<BlobBaseFeesChart dataset={datasets} />));

  const chartDatasets = chartBase.props?.dataset as TimeseriesDataset[];
  const combined = chartDatasets.find((d) => d.id === "combined");
  const columns = combined?.source as unknown as Record<string, unknown[]>;

  return { datasets: chartDatasets, columns, series: chartBase.props?.series };
}

beforeEach(() => {
  chartBase.props = undefined;
});

describe("BlobBaseFeesChart", () => {
  describe("when it has the datasets of many rollups and categories", () => {
    const datasets = [
      dataset("rollup-base", {
        totalBlobBaseFee: ["100", "300"],
        totalTransactions: [1, 3],
      }),
      dataset("category-other", {
        totalBlobBaseFee: ["200", null],
        totalTransactions: [1, null],
      }),
    ];

    it("should add the fees and the transactions of all the datasets", () => {
      const { columns } = renderChart(datasets);

      expect(columns.totalBlobBaseFee).toEqual([300, 300]);
      expect(columns.totalTransactions).toEqual([2, 3]);
    });

    it("should show the average fee of all the datasets", () => {
      expect(renderChart(datasets).columns.blobBaseFeePerTx).toEqual([
        150, 100,
      ]);
    });

    it("should show one bar series for each dataset and one average line on the right axis", () => {
      const series = renderChart(datasets).series as {
        type: string;
        id: string;
        yAxisIndex?: number;
      }[];

      expect(
        series.map(({ type, id, yAxisIndex }) => [type, id, yAxisIndex])
      ).toEqual([
        ["bar", "rollup-base", undefined],
        ["bar", "category-other", undefined],
        ["line", "combined", 1],
      ]);
    });
  });

  describe("when no dataset has a value at a timestamp", () => {
    it("should show no value at that timestamp", () => {
      const { columns } = renderChart([
        dataset("rollup-base", {
          totalBlobBaseFee: [null, "100"],
          totalTransactions: [null, 1],
        }),
        dataset("category-other", {
          totalBlobBaseFee: [null, "200"],
          totalTransactions: [null, 1],
        }),
      ]);

      expect(columns.totalBlobBaseFee).toEqual([null, 300]);
    });
  });
});
