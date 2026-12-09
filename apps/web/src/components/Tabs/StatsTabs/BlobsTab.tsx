import type { FC } from "react";
import { useMemo } from "react";

import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { toSingleDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { buildPeriodAverageCard } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { combineSelection, fillEmptyPeriods } from "./helpers/datasets";
import type { AggregatedMetrics } from "./helpers/metrics";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const UNIQUE_BLOBS_DESCRIPTION =
  "The number of distinct blobs that first appear in the selected period, identified by their versioned hashes.";

const UNIQUE_BLOBS_BAR_DESCRIPTION =
  "The bar compares it with the total number of blobs.";

const UNIQUE_BLOBS_FILTER_DESCRIPTION =
  "A blob that first appears in transactions of two selected categories or rollups is counted in each of them.";

// The count that the bar of the Avg. Blobs card shows for each period.
const PERIOD_METRICS = ["totalBlobs"] as const;

/**
 * A bar with the unique blobs, out of all the blobs. The bar loads while the
 * stats load. It is not there when a value is not known.
 */
function UniqueBlobsProgress({ metrics }: { metrics?: AggregatedMetrics }) {
  if (!metrics) {
    return <MetricProgressBarSkeleton />;
  }

  const { totalUniqueBlobs, totalBlobs } = metrics;

  if (totalUniqueBlobs === undefined || !totalBlobs) {
    return null;
  }

  return (
    <MetricProgressBar
      value={totalUniqueBlobs}
      total={totalBlobs}
      unit="blobs"
      ariaLabel="Unique blobs out of the total blobs"
    />
  );
}

/**
 * The blobs of each period of the time frame, for the bar of the Avg. Blobs
 * card. Only a detail page has the periods of its time frame. With a filter,
 * the values are the sums of the selected rows, and a period where the
 * selection has no row has zero.
 */
function useBlobPeriods({
  variant,
  categorized,
  global,
  isFiltered,
}: StatsSectionProps): TimeseriesDataset | undefined {
  const { datasets: categorizedDatasets } = categorized;
  const { datasets: globalDatasets } = global;

  return useMemo(() => {
    if (variant !== "detail") {
      return undefined;
    }

    const globalDataset = toSingleDataset(globalDatasets);

    if (!isFiltered) {
      return globalDataset;
    }

    const selection = combineSelection(categorizedDatasets, PERIOD_METRICS);

    return selection && globalDataset
      ? fillEmptyPeriods(selection, globalDataset, PERIOD_METRICS)
      : undefined;
  }, [variant, categorizedDatasets, globalDatasets, isFiltered]);
}

function getBlobsCards(
  { variant, metrics, categorized, global, isFiltered }: StatsSectionProps,
  periods?: TimeseriesDataset
): MetricsSectionCard[] {
  const isDetail = variant === "detail";
  const isPeriodsLoading =
    !metrics || categorized.isLoading || global.isLoading;

  return [
    {
      name: "Total Blobs",
      description:
        "The number of blobs in the selected scope. Repeated blobs are counted each time they appear.",
      metric: { primary: { value: metrics?.totalBlobs } },
    },
    // Only a detail page has the periods of its time frame. The overview
    // cards are all-time values, and its charts show only the last days.
    ...(isDetail
      ? [
          buildPeriodAverageCard({
            name: "Avg. Blobs",
            description:
              "The average number of blobs in one period of the chart. The bar shows the periods with the lowest and the highest number of blobs. The current period is not used.",
            dataset: periods,
            metric: "totalBlobs",
            isLoading: isPeriodsLoading,
            unit: "blobs",
            ariaLabel: "Blobs in one period",
          }),
        ]
      : []),
    {
      name: "Total Unique Blobs",
      description: [
        UNIQUE_BLOBS_DESCRIPTION,
        UNIQUE_BLOBS_BAR_DESCRIPTION,
        ...(isFiltered ? [UNIQUE_BLOBS_FILTER_DESCRIPTION] : []),
      ].join(" "),
      metric: { primary: { value: metrics?.totalUniqueBlobs } },
      footer: <UniqueBlobsProgress metrics={metrics} />,
    },
    {
      name: "Total Blob Size",
      description: "The total size of blobs, including padding bytes.",
      metric: { primary: { value: metrics?.totalBlobSize, type: "bytes" } },
    },
  ];
}

export const BlobsTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized } = props;
  const { metric, setMetric } = useBlobMetric(variant);
  const periods = useBlobPeriods(props);

  return (
    <StatsViewsLayout
      section={props}
      views={[
        {
          page: "blobs",
          cards: getBlobsCards(props, periods),
          chart: (
            <BlobsChart
              {...buildChartProps(variant, categorized, "blobs", {
                query: getBlobMetricQuery(metric),
              })}
              metric={metric}
              onMetricChange={setMetric}
            />
          ),
        },
      ]}
    />
  );
};
