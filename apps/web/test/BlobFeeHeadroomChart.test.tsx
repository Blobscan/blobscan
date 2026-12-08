// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BlobFeeHeadroomChart } from "~/components/TimeseriesCharts/BlobFeeHeadroomChart";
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

describe("BlobFeeHeadroomChart", () => {
  describe("when a period has blob fees", () => {
    it("should show the maximum blob fee divided by the blob fee", () => {
      const columns = renderChartColumns(
        BlobFeeHeadroomChart,
        dataset("rollup-base", {
          totalBlobBaseFee: ["4096", null],
          totalBlobMaxFee: ["12288", null],
        })
      );

      expect(columns["rollup-base"]?.blobFeeHeadroom).toEqual([3, null]);
    });
  });
});
