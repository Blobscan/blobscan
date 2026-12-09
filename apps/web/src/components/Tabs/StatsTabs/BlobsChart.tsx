import { useState } from "react";

import { z } from "@blobscan/zod";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { ChartMetricSelect } from "~/components/Selects";
import type { ChartMetricOption } from "~/components/Selects";
import { TotalBlobSizeChart } from "~/components/TimeseriesCharts/TotalBlobSizeChart";
import { TotalBlobsChart } from "~/components/TimeseriesCharts/TotalBlobsChart";
import { TotalUniqueBlobsChart } from "~/components/TimeseriesCharts/TotalUniqueBlobsChart";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import { useUrlState } from "~/hooks/useUrlState";
import type { StatsVariant } from "./types";

export const BLOB_METRICS = ["blobs", "unique", "size"] as const;

/** The value that the Blobs chart shows for each period. */
export type BlobMetric = (typeof BLOB_METRICS)[number];

const DEFAULT_BLOB_METRIC: BlobMetric = "blobs";

// The bars of the blobs and of the size have the same rollups: each blob has
// the same size. The unique blobs are the blobs that first appear in each
// period, so the periods of one row add up with no blob counted two times.
// A blob that first appears in transactions of two rollups is in the unique
// blobs of each of them, so the total of the stacked bars can count it two
// times. The blob gas used is in the Gas section.
const CHARTS: Record<BlobMetric, TimeseriesChartComponent> = {
  blobs: TotalBlobsChart,
  unique: TotalUniqueBlobsChart,
  size: TotalBlobSizeChart,
};

const OPTIONS: readonly ChartMetricOption<BlobMetric>[] = [
  { value: "blobs", label: "Blobs", description: "Number of blobs" },
  {
    value: "unique",
    label: "Unique blobs",
    description: "Blobs that first appear",
  },
  { value: "size", label: "Size", description: "Bytes, with padding" },
];

/** The metrics that the categorized query must have for the Blobs chart. */
export const BLOB_CHART_METRICS = BLOB_METRICS.flatMap(
  (metric) => CHARTS[metric].requiredMetrics
);

// An unknown value selects the default metric.
const metricParamSchema = z.object({
  metric: z.enum(BLOB_METRICS).optional().catch(undefined),
});

/**
 * The selected metric of the Blobs chart. The detail page keeps it in the
 * URL, so that a link can open a metric. The overview keeps it in the state
 * of the chart, and its link gives it to the detail page.
 */
export function useBlobMetric(variant: StatsVariant) {
  const [stateMetric, setStateMetric] =
    useState<BlobMetric>(DEFAULT_BLOB_METRIC);
  const { state, updateState } = useUrlState(metricParamSchema);

  if (variant === "overview") {
    return { metric: stateMetric, setMetric: setStateMetric };
  }

  return {
    metric: state?.metric ?? DEFAULT_BLOB_METRIC,
    // The default metric is not in the URL.
    setMetric: (metric: BlobMetric) =>
      updateState({
        metric: metric !== DEFAULT_BLOB_METRIC ? metric : undefined,
      }),
  };
}

/** The query of a link to the detail page for a metric. */
export function getBlobMetricQuery(metric: BlobMetric) {
  return { metric: metric !== DEFAULT_BLOB_METRIC ? metric : undefined };
}

export type BlobsChartProps = TimeseriesChartProps & {
  metric: BlobMetric;
  onMetricChange: (metric: BlobMetric) => void;
};

/**
 * The blobs of each period by rollup, as a count, a count of unique blobs or
 * a size. The header has a selector before the other header controls.
 */
export function BlobsChart({
  metric,
  onMetricChange,
  headerControls,
  ...chartProps
}: BlobsChartProps) {
  const Chart = CHARTS[metric];

  return (
    <Chart
      {...chartProps}
      headerControls={
        <div className="flex items-center gap-3">
          <ChartMetricSelect
            options={OPTIONS}
            value={metric}
            onChange={onMetricChange}
            aria-label="Select the chart metric"
          />
          {headerControls}
        </div>
      }
    />
  );
}
