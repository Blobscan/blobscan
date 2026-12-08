// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BlobCostPerKibChart } from "~/components/TimeseriesCharts/BlobCostPerKibChart";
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

describe("BlobCostPerKibChart", () => {
  describe("when a period has blob data", () => {
    it("should show the blob fee of a KiB of the used blob space", () => {
      const columns = renderChartColumns(BlobCostPerKibChart, [
        // 192 KiB of data in the first period, and no data in the second.
        dataset("rollup-base", {
          totalBlobBaseFee: ["4096", "4096"],
          totalBlobUsageSize: ["196608", "0"],
        }),
      ]);

      expect(columns["rollup-base"]?.blobBaseFeePerKib).toEqual([
        4096 / 192,
        null,
      ]);
    });
  });
});
