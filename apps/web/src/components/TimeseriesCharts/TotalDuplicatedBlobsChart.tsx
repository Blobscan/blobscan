import { createTimeseriesChart } from "./factories";

// A blob that first appears in transactions of two rollups is in the unique
// blobs of each of them. It is then not in the duplicated blobs of the two
// rollups, so the total of the stacked bars can be one less for that blob.
// The Total Blobs card uses the unique blobs of the network, so its
// duplicated blobs can be more than that total. The description tells this.
export const TotalDuplicatedBlobsChart = createTimeseriesChart({
  baseProps: {
    description:
      "The number of blobs in each period that appeared before, in that period or in an earlier one. It is the total blobs minus the blobs that first appear in the period. A blob that first appears in transactions of two rollups is a unique blob in each of them, so the total of the bars can be lower than the duplicated blobs of the network.",
    title: "Total Duplicated Blobs",
    yAxis: {
      type: "count",
    },
    timeseries: [
      {
        type: "bar",
        metric: "totalDuplicatedBlobs",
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
  requiredMetrics: ["totalBlobs", "totalUniqueBlobs"],
  componentName: "TotalDuplicatedBlobsChart",
});
