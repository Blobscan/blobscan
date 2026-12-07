import { useState } from "react";

import { z } from "@blobscan/zod";

import type { TimeseriesChartProps } from "~/components/Charts/TimeseriesChartBase";
import { Listbox } from "~/components/Selects";
import type { SelectOption } from "~/components/Selects";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import { TotalBlobSizeChart } from "~/components/TimeseriesCharts/TotalBlobSizeChart";
import { TotalBlobsChart } from "~/components/TimeseriesCharts/TotalBlobsChart";
import type { TimeseriesChartComponent } from "~/components/TimeseriesCharts/factories";
import { useUrlState } from "~/hooks/useUrlState";
import type { StatsVariant } from "./types";

export const BLOB_METRICS = ["blobs", "size", "gas"] as const;

/** The value that the Blobs chart shows for each period. */
export type BlobMetric = (typeof BLOB_METRICS)[number];

const DEFAULT_BLOB_METRIC: BlobMetric = "blobs";

// The bars of the three metrics have the same rollups: each blob has the
// same size and uses the same blob gas.
const CHARTS: Record<BlobMetric, TimeseriesChartComponent> = {
  blobs: TotalBlobsChart,
  size: TotalBlobSizeChart,
  gas: TotalBlobGasUsedChart,
};

const OPTION_BY_METRIC: Record<BlobMetric, SelectOption<BlobMetric>> = {
  blobs: { value: "blobs", label: "Blobs" },
  size: { value: "size", label: "Size" },
  gas: { value: "gas", label: "Gas" },
};

const OPTIONS = BLOB_METRICS.map((metric) => OPTION_BY_METRIC[metric]);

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
 * The blobs of each period by rollup, as a count, a size or the blob gas
 * used. The header has a selector before the other header controls.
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
          <div className="w-24">
            <Listbox
              options={OPTIONS}
              selected={OPTION_BY_METRIC[metric]}
              onChange={(option) => onMetricChange(option.value)}
            />
          </div>
          {headerControls}
        </div>
      }
    />
  );
}
