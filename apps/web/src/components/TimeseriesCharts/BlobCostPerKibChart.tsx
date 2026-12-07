import type { Axis } from "../Charts/ChartBase";
import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";
import type { FormulaMetric } from "./helpers";

const DESCRIPTION =
  "The blob fee of a KiB of blob data in each period, for each rollup and category (lines), and for all of them (thick line). The unused blob space is not in the data, so a rollup that fills its blobs pays less for each KiB.";

function createBlobCostPerKibChart({
  metric,
  yAxis,
  componentName,
}: {
  metric: FormulaMetric;
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title: "Blob Cost per KiB by Rollup",
      description: DESCRIPTION,
      yAxis,
      timeseries: [
        { type: "line", metric, showArea: false },
        {
          name: "Avg. Cost per KiB",
          type: "line",
          metric,
          color: GLOBAL_MAIN_SERIES_COLOR,
          showArea: false,
          lineStyle: { width: 3 },
          combined: true,
          z: 3,
        },
      ],
      skeletonOpts: { chart: { variant: "line" } },
    },
    requiredMetrics: getMetricColumns(
      metric
    ) as TimeseriesChartComponent["requiredMetrics"],
    componentName,
  });
}

/**
 * The blob fee of a KiB of blob data, in a line for each rollup and category
 * and in a line for all of them. It shows Ether, the same as the other fee
 * charts.
 */
export const BlobCostPerKibChart = createBlobCostPerKibChart({
  metric: "blobBaseFeePerKib",
  yAxis: {
    type: "average",
    unitType: "ether",
    unit: "wei",
    displayUnit: "ether",
  },
  componentName: "BlobCostPerKibChart",
});

/** The USD form of BlobCostPerKibChart. */
export const BlobCostPerKibUsdChart = createBlobCostPerKibChart({
  metric: "blobBaseFeeUsdPerKib",
  yAxis: { type: "average", unitType: "fiat", unit: "USD" },
  componentName: "BlobCostPerKibUsdChart",
});
