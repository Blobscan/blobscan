import { useState } from "react";

import type { Axis, ChartBaseProps } from "../Charts/ChartBase";
import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import { ChartMetricSelect } from "../Selects";
import type { ChartMetricOption } from "../Selects";
import {
  BLOB_USAGE_RANGES,
  BLOB_USAGE_TOTAL_METRICS,
} from "./blob-usage-ranges";
import type { BlobUsageRange } from "./blob-usage-ranges";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

type DistributionMode = "share" | "count";

// The names are the same as in the selector of the Blobs chart.
const MODE_OPTIONS: readonly ChartMetricOption<DistributionMode>[] = [
  { value: "share", label: "Share", description: "Percent of blobs per range" },
  { value: "count", label: "Blobs", description: "Number of blobs per range" },
];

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

// The value that each mode draws. The share mode draws the share of each
// range and shows the counts in the tooltip. The count mode draws the
// counts.
const MODE_CONFIGS = {
  share: {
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
  share: createDistributionChart("share"),
  count: createDistributionChart("count"),
};

/**
 * Shows the blob usage size distribution as shares (bars stacked to 100%) or
 * as counts. The chart header has a selector of the mode before the other
 * header controls.
 */
function BlobUsageSizeDistribution({
  headerControls,
  ...chartProps
}: TimeseriesChartProps) {
  const [mode, setMode] = useState<DistributionMode>("share");
  const Chart = CHARTS[mode];

  return (
    <Chart
      {...chartProps}
      headerControls={
        <div className="flex items-center gap-3">
          <ChartMetricSelect
            options={MODE_OPTIONS}
            value={mode}
            onChange={setMode}
            aria-label="Select the distribution mode"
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
