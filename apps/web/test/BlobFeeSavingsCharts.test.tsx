// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  TxFeesSavedChart,
  WastedBlobFeesChart,
} from "~/components/TimeseriesCharts/BlobFeeSavingsCharts";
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

// A quarter of the blob space of the first period is unused. The second
// period has no fees.
const BASE = dataset("rollup-base", {
  totalTransactions: [2, 0],
  totalBlobBaseFee: ["4096", null],
  totalBlobAsCalldataFee: ["10000", null],
  totalBlobSize: ["262144", "0"],
  totalBlobUsageSize: ["196608", "0"],
});

describe("TxFeesSavedChart", () => {
  describe("when a period has blob fees", () => {
    it("should show the calldata cost minus the blob fee", () => {
      expect(
        renderChartColumns(TxFeesSavedChart, [BASE])["rollup-base"]
          ?.totalTxFeesSaved
      ).toEqual([5904, null]);
    });

    it("should show the calldata cost divided by the blob fee", () => {
      expect(
        renderChartColumns(TxFeesSavedChart, [BASE]).combined?.blobSavingsRatio
      ).toEqual([10000 / 4096, null]);
    });
  });
});

describe("WastedBlobFeesChart", () => {
  describe("when the blobs of a period are not full", () => {
    it("should show the blob fee of the unused blob space", () => {
      expect(
        renderChartColumns(WastedBlobFeesChart, [BASE])["rollup-base"]
          ?.totalWastedBlobFee
      ).toEqual([1024, null]);
    });

    it("should show the wasted blob fee of a transaction", () => {
      expect(
        renderChartColumns(WastedBlobFeesChart, [BASE]).combined
          ?.wastedBlobFeePerTx
      ).toEqual([512, null]);
    });
  });
});
