import { BLOB_USAGE_RANGE_COLORS } from "./colors";
import { createTimeseriesChart } from "./factories";

const [range0To25, range25To50, range50To75, range75To100] =
  BLOB_USAGE_RANGE_COLORS;

export const BlobUsageSizeDistributionChart = createTimeseriesChart({
  baseProps: {
    description:
      "The share of the blobs of each period in each usage size range. The usage size is the size of the blob data after trailing zero bytes are removed, as a percentage of the blob size.",
    title: "Blob Usage Size Distribution",
    yAxis: {
      type: "average",
      unitType: "percentage",
    },
    timeseries: [
      {
        name: "0-25%",
        type: "bar",
        metric: "blobsUsage0To25Share",
        stack: "total",
        color: range0To25,
      },
      {
        name: "25-50%",
        type: "bar",
        metric: "blobsUsage25To50Share",
        stack: "total",
        color: range25To50,
      },
      {
        name: "50-75%",
        type: "bar",
        metric: "blobsUsage50To75Share",
        stack: "total",
        color: range50To75,
      },
      {
        name: "75-100%",
        type: "bar",
        metric: "blobsUsage75To100Share",
        stack: "total",
        color: range75To100,
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
      legend: {
        itemCount: 4,
      },
    },
  },
  requiredMetrics: [
    "totalBlobs",
    "totalBlobsUsage0To25",
    "totalBlobsUsage25To50",
    "totalBlobsUsage50To75",
    "totalBlobsUsage75To100",
  ],
  componentName: "BlobUsageSizeDistributionChart",
});
