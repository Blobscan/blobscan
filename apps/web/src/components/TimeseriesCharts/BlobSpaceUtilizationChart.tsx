import { BLOB_SPACE_CAPACITY_METRICS } from "./blob-space-capacity";
import { GLOBAL_MAIN_SERIES_COLOR, LINE_ACCENT_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";

export const BlobSpaceUtilizationChart = createTimeseriesChart({
  baseProps: {
    description:
      "The blob gas used in each period as a percentage of the blob gas limit of all the blocks of the period. The target line shows the blob gas target as a percentage of the limit.",
    title: "Blob Space Utilization",
    yAxis: {
      type: "average",
      unitType: "percentage",
    },
    timeseries: [
      {
        name: "Utilization",
        type: "line",
        metric: "blobSpaceUtilization",
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
      },
      {
        name: "Target",
        type: "line",
        metric: "blobSpaceUtilizationAtTarget",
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
  requiredMetrics: ["blobSpaceUtilization", ...BLOB_SPACE_CAPACITY_METRICS],
  componentName: "BlobSpaceUtilizationChart",
});
