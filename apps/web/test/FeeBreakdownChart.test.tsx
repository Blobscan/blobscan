// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FeeBreakdownChart } from "~/components/TimeseriesCharts/FeeBreakdownChart";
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

describe("FeeBreakdownChart", () => {
  describe("when a period has no execution fee data", () => {
    // The second period has no execution fee data.
    const selection = dataset("combined", {
      totalBlobBaseFee: ["100", "200"],
      totalExecutionBaseFee: ["30", null],
      totalPriorityFee: ["10", null],
    });

    it("should read the tooltip total from the total fee", () => {
      renderChartColumns(FeeBreakdownChart, selection);

      expect(chartBase.props?.tooltipOpts?.totalColumn).toBe("totalFee");
    });

    it("should have no total fee, not only the blob fee", () => {
      expect(
        renderChartColumns(FeeBreakdownChart, selection).combined?.totalFee
      ).toEqual([140, null]);
    });
  });
});
