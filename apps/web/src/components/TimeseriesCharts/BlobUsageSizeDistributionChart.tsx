import {
  BLOB_USAGE_RANGES,
  BLOB_USAGE_TOTAL_METRICS,
} from "./blob-usage-ranges";
import { createTimeseriesChart } from "./factories";

type BlobUsageRange = (typeof BLOB_USAGE_RANGES)[number];

function toBarSeries({ label, shareMetric, color }: BlobUsageRange) {
  return {
    name: label,
    type: "bar",
    metric: shareMetric,
    stack: "total",
    color,
  } as const;
}

// The chart needs at least one series, so the first range is separate.
const [firstRange, ...otherRanges] = BLOB_USAGE_RANGES;

export const BlobUsageSizeDistributionChart = createTimeseriesChart({
  baseProps: {
    description:
      "The share of the blobs of each period in each usage size range. The usage size is the size of the blob data after trailing zero bytes are removed, as a percentage of the blob size.",
    title: "Blob Usage Size Distribution",
    yAxis: {
      type: "average",
      unitType: "percentage",
    },
    timeseries: [toBarSeries(firstRange), ...otherRanges.map(toBarSeries)],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
      legend: {
        itemCount: BLOB_USAGE_RANGES.length,
      },
    },
  },
  requiredMetrics: ["totalBlobs", ...BLOB_USAGE_TOTAL_METRICS],
  componentName: "BlobUsageSizeDistributionChart",
});
