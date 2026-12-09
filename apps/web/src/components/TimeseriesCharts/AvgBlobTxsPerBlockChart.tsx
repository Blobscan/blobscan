import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";

export const AvgBlobTxsPerBlockChart = createTimeseriesChart({
  baseProps: {
    description:
      "The average number of blob transactions in a block that contains blobs, in each period.",
    title: "Avg. Blob Txs per Block",
    yAxis: { type: "average" },
    legendPosition: "bottom",
    timeseries: [
      {
        name: "Avg. Blob Txs per Block",
        type: "line",
        metric: "blobTxsPerBlock",
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "line",
      },
    },
  },
  requiredMetrics: getMetricColumns(
    "blobTxsPerBlock"
  ) as TimeseriesChartComponent["requiredMetrics"],
  componentName: "AvgBlobTxsPerBlockChart",
});
