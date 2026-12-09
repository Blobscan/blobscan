import { GLOBAL_MAIN_SERIES_COLOR, LINE_ACCENT_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns } from "./helpers";

export const AvgBlobsPerBlockChart = createTimeseriesChart({
  baseProps: {
    description:
      "The average number of blobs in a block, in each period. All the blocks of the period count, with or without blobs. The target line shows the number of blobs in a block that the protocol targets. A fork changes the target.",
    title: "Avg. Blobs per Block",
    yAxis: { type: "average" },
    legendPosition: "bottom",
    timeseries: [
      {
        name: "Avg. Blobs per Block",
        type: "line",
        metric: "blobsPerBlock",
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
      },
      {
        name: "Target",
        type: "line",
        metric: "targetBlobsPerBlock",
        color: LINE_ACCENT_COLOR,
        showArea: false,
        // Only the point of the current period shows.
        showSymbol: false,
        lineStyle: { width: 2 },
        z: 3,
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "line",
      },
      legend: {
        itemCount: 2,
      },
    },
  },
  requiredMetrics: [
    ...new Set(
      (["blobsPerBlock", "targetBlobsPerBlock"] as const).flatMap(
        getMetricColumns
      )
    ),
  ] as TimeseriesChartComponent["requiredMetrics"],
  componentName: "AvgBlobsPerBlockChart",
});
