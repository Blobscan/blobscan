// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExecutionFeesChart } from "~/components/TimeseriesCharts/ExecutionFeesChart";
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

describe("ExecutionFeesChart", () => {
  // The second period has no priority fee data.
  const columns = () =>
    renderChartColumns(ExecutionFeesChart, [
      dataset("rollup-base", {
        totalTransactions: [2, 4],
        totalExecutionBaseFee: ["30", "50"],
        totalPriorityFee: ["10", null],
      }),
    ]);

  describe("when a period has the execution fee data", () => {
    it("should show the execution base fee and the priority fee together", () => {
      expect(columns()["rollup-base"]?.totalExecutionFee?.[0]).toBe(40);
    });

    it("should show the average execution fee of a transaction", () => {
      expect(columns().combined?.executionFeePerTx?.[0]).toBe(20);
    });
  });

  describe("when a period has no execution fee data", () => {
    it("should show no execution fee, not only the base fee", () => {
      expect(columns()["rollup-base"]?.totalExecutionFee?.[1]).toBeNull();
    });
  });
});
