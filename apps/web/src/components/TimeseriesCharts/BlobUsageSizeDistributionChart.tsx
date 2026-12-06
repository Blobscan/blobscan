import { useState } from "react";

import type { Axis, ChartBaseProps } from "../Charts/ChartBase";
import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import { SlideToggle } from "../Toggles";
import {
  BLOB_USAGE_RANGES,
  BLOB_USAGE_TOTAL_METRICS,
} from "./blob-usage-ranges";
import type { BlobUsageRange } from "./blob-usage-ranges";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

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
  "The usage size is the size of the blob data after trailing zero bytes are removed, as a percentage of the blob size. It shows how full a blob is, not how much of its data is useful to an application: a blob can contain padding or other data that the application does not use.";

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

// The value that each mode draws. The percentage mode draws the share of
// each range and shows the counts in the tooltip. The count mode draws the
// counts.
const MODE_CONFIGS = {
  percentage: {
    description:
      "The share of the blobs of each period in each usage size range.",
    metricKey: "shareMetric",
    yAxis: { type: "average", unitType: "percentage" },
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
    componentName: "BlobUsageSizeShareChart",
  },
  count: {
    description: "The number of blobs of each period in each usage size range.",
    metricKey: "totalMetric",
    yAxis: { type: "count" },
    tooltipOpts: TOOLTIP_OPTS,
    componentName: "BlobUsageSizeCountChart",
  },
} as const satisfies Record<
  DistributionMode,
  {
    description: string;
    metricKey: "shareMetric" | "totalMetric";
    yAxis: Axis;
    tooltipOpts: ChartBaseProps["tooltipOpts"];
    componentName: string;
  }
>;

// The chart needs at least one series, so the first range is separate.
const [firstRange, ...otherRanges] = BLOB_USAGE_RANGES;

function createDistributionChart(mode: DistributionMode) {
  const { description, metricKey, yAxis, tooltipOpts, componentName } =
    MODE_CONFIGS[mode];
  const toBarSeries = (range: BlobUsageRange) =>
    ({
      name: range.label,
      type: "bar",
      metric: range[metricKey],
      stack: "total",
      color: range.color,
    } as const);

  return createTimeseriesChart({
    baseProps: {
      description: `${description} ${USAGE_SIZE_DESCRIPTION}`,
      title: TITLE,
      yAxis,
      timeseries: [toBarSeries(firstRange), ...otherRanges.map(toBarSeries)],
      sortSeries: false,
      skeletonOpts: SKELETON_OPTS,
      tooltipOpts,
    },
    requiredMetrics: REQUIRED_METRICS,
    componentName,
  });
}

const CHARTS: Record<DistributionMode, TimeseriesChartComponent> = {
  percentage: createDistributionChart("percentage"),
  count: createDistributionChart("count"),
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
