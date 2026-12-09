import { createTimeseriesChart } from "./factories";

export const TotalUniqueBlobsChart = createTimeseriesChart({
  baseProps: {
    description:
      "The number of distinct blobs that first appear in each period, identified by their versioned hashes.",
    title: "Total Unique Blobs",
    yAxis: {
      type: "count",
    },
    timeseries: [
      {
        type: "bar",
        metric: "totalUniqueBlobs",
        stack: "total",
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
    },
    tooltipOpts: {
      displayTotal: true,
    },
  },
  requiredMetrics: ["totalUniqueBlobs"],
  componentName: "TotalUniqueBlobsChart",
});
