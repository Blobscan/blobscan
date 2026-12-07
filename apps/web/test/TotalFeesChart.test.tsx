// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  TotalFeesChart,
  TotalFeesUsdChart,
} from "~/components/TimeseriesCharts/TotalFeesChart";
import { chartBase, dataset, renderChartColumns } from "./helpers/chart-base";

vi.mock("~/components/Charts/ChartBase", async () => ({
  ChartBase: (await import("./helpers/chart-base")).FakeChartBase,
}));
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  chartBase.props = undefined;
});

describe("TotalFeesChart", () => {
  // The second period has no execution fee data.
  const base = dataset("rollup-base", {
    totalTransactions: [2, 4],
    totalBlobBaseFee: ["100", "200"],
    totalExecutionBaseFee: ["30", null],
    totalPriorityFee: ["10", null],
  });

  describe("when a period has the blob fee and the execution fees", () => {
    it("should show the sum of the three fees", () => {
      expect(
        renderChartColumns(TotalFeesChart, [base])["rollup-base"]?.totalFee?.[0]
      ).toBe(140);
    });

    it("should show the average total fee of a transaction", () => {
      expect(
        renderChartColumns(TotalFeesChart, [base]).combined?.totalFeePerTx?.[0]
      ).toBe(70);
    });
  });

  describe("when a period has no execution fee data", () => {
    it("should show no total fee, not only the blob fee", () => {
      const columns = renderChartColumns(TotalFeesChart, [base]);

      expect(columns["rollup-base"]?.totalFee?.[1]).toBeNull();
      expect(columns.combined?.totalFeePerTx?.[1]).toBeNull();
    });
  });

  describe("when a rollup has transactions but no execution fee data", () => {
    it("should show no average for all the rollups, not a partial average", () => {
      const columns = renderChartColumns(TotalFeesChart, [
        dataset("rollup-base", {
          totalTransactions: [2, 2],
          totalBlobBaseFee: ["100", "100"],
          totalExecutionBaseFee: ["30", "30"],
          totalPriorityFee: ["10", "10"],
        }),
        dataset("rollup-arbitrum", {
          totalTransactions: [1, 1],
          totalBlobBaseFee: ["50", "50"],
          totalExecutionBaseFee: [null, "20"],
          totalPriorityFee: [null, "0"],
        }),
      ]);

      expect(columns.combined?.totalFeePerTx).toEqual([null, 70]);
    });
  });

  describe("when a rollup has no transactions and no execution fee data", () => {
    it("should show the average of the other rollups", () => {
      const columns = renderChartColumns(TotalFeesChart, [
        dataset("rollup-base", {
          totalTransactions: [2, 2],
          totalBlobBaseFee: ["100", "100"],
          totalExecutionBaseFee: ["30", "30"],
          totalPriorityFee: ["10", "10"],
        }),
        dataset("rollup-arbitrum", {
          totalTransactions: [0, 0],
          totalBlobBaseFee: [null, null],
          totalExecutionBaseFee: [null, null],
          totalPriorityFee: [null, null],
        }),
      ]);

      expect(columns.combined?.totalFeePerTx).toEqual([70, 70]);
    });
  });
});

describe("TotalFeesUsdChart", () => {
  describe("when a rollup has an execution fee but no USD price", () => {
    it("should show the USD average of the transactions with a USD price", () => {
      const columns = renderChartColumns(TotalFeesUsdChart, [
        dataset("rollup-base", {
          totalTransactions: [2, 2],
          totalUsdPricedTransactions: [2, 2],
          totalBlobBaseFeeUsd: [10, 10],
          totalExecutionBaseFee: ["30", "30"],
          totalExecutionBaseFeeUsd: [3, 3],
          totalPriorityFee: ["10", "10"],
          totalPriorityFeeUsd: [1, 1],
        }),
        dataset("rollup-arbitrum", {
          totalTransactions: [1, 1],
          totalUsdPricedTransactions: [0, 0],
          totalBlobBaseFeeUsd: [null, null],
          totalExecutionBaseFee: ["10", "10"],
          totalExecutionBaseFeeUsd: [null, null],
          totalPriorityFee: ["0", "0"],
          totalPriorityFeeUsd: [null, null],
        }),
      ]);

      expect(columns.combined?.totalFeeUsdPerTx).toEqual([7, 7]);
    });
  });
});
