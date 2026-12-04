import { useState } from "react";

import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import { SlideToggle } from "../Toggles";
import {
  BLOB_USAGE_RANGES,
  BLOB_USAGE_TOTAL_METRICS,
} from "./blob-usage-ranges";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

type BlobUsageRange = (typeof BLOB_USAGE_RANGES)[number];

type DistributionMode = "percentage" | "count";

const MODES: readonly [DistributionMode, DistributionMode] = [
  "percentage",
  "count",
];

const MODE_LABELS: Record<DistributionMode, string> = {
  percentage: "Percentage",
  count: "Count",
};

const TITLE = "Blob Usage Size Distribution";

const USAGE_SIZE_DESCRIPTION =
  "The usage size is the size of the blob data after trailing zero bytes are removed, as a percentage of the blob size.";

const REQUIRED_METRICS = ["totalBlobs", ...BLOB_USAGE_TOTAL_METRICS] as [
  "totalBlobs",
  ...typeof BLOB_USAGE_TOTAL_METRICS
];

// In both modes, the tooltip shows the number of blobs of each range and its
// percentage of all the blobs. The order is from the largest range to the
// smallest range.
const TOOLTIP_OPTS = {
  displayTotal: true,
  totalColumn: "totalBlobs",
  totalLabel: "Total blobs",
} as const;

const SKELETON_OPTS = {
  chart: { variant: "bar" },
  legend: { itemCount: BLOB_USAGE_RANGES.length },
} as const;

function toBarSeries(
  { label, color }: BlobUsageRange,
  metric: BlobUsageRange["shareMetric"] | BlobUsageRange["totalMetric"]
) {
  return {
    name: label,
    type: "bar",
    metric,
    stack: "total",
    color,
  } as const;
}

// The chart needs at least one series, so the first range is separate.
const [firstRange, ...otherRanges] = BLOB_USAGE_RANGES;

const BlobUsageSizeShareChart = createTimeseriesChart({
  baseProps: {
    description: `The share of the blobs of each period in each usage size range. ${USAGE_SIZE_DESCRIPTION}`,
    title: TITLE,
    yAxis: {
      type: "average",
      unitType: "percentage",
    },
    timeseries: [
      toBarSeries(firstRange, firstRange.shareMetric),
      ...otherRanges.map((range) => toBarSeries(range, range.shareMetric)),
    ],
    sortSeries: false,
    skeletonOpts: SKELETON_OPTS,
    tooltipOpts: {
      ...TOOLTIP_OPTS,
      valueColumns: Object.fromEntries(
        BLOB_USAGE_RANGES.map(({ shareMetric, totalMetric }) => [
          shareMetric,
          totalMetric,
        ])
      ),
      valueAxis: { type: "count" },
    },
  },
  requiredMetrics: REQUIRED_METRICS,
  componentName: "BlobUsageSizeShareChart",
});

const BlobUsageSizeCountChart = createTimeseriesChart({
  baseProps: {
    description: `The number of blobs of each period in each usage size range. ${USAGE_SIZE_DESCRIPTION}`,
    title: TITLE,
    yAxis: {
      type: "count",
    },
    timeseries: [
      toBarSeries(firstRange, firstRange.totalMetric),
      ...otherRanges.map((range) => toBarSeries(range, range.totalMetric)),
    ],
    sortSeries: false,
    skeletonOpts: SKELETON_OPTS,
    tooltipOpts: TOOLTIP_OPTS,
  },
  requiredMetrics: REQUIRED_METRICS,
  componentName: "BlobUsageSizeCountChart",
});

const CHARTS: Record<DistributionMode, TimeseriesChartComponent> = {
  percentage: BlobUsageSizeShareChart,
  count: BlobUsageSizeCountChart,
};

/**
 * Shows the blob usage size distribution as shares (bars stacked to 100%) or
 * as counts. The chart header has a Percentage/Count toggle before the other
 * header controls.
 */
function BlobUsageSizeDistribution({
  headerControls,
  ...chartProps
}: TimeseriesChartProps) {
  const [mode, setMode] = useState<DistributionMode>("percentage");
  const Chart = CHARTS[mode];

  return (
    <Chart
      {...chartProps}
      headerControls={
        <div className="flex items-center gap-3">
          <SlideToggle
            options={MODES}
            value={mode}
            onChange={setMode}
            labels={MODE_LABELS}
          />
          {headerControls}
        </div>
      }
    />
  );
}

export const BlobUsageSizeDistributionChart: TimeseriesChartComponent =
  Object.assign(BlobUsageSizeDistribution, {
    displayName: "BlobUsageSizeDistributionChart",
    requiredMetrics: REQUIRED_METRICS,
  });
