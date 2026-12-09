import type { FC } from "react";
import { useMemo } from "react";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { TotalDuplicatedBlobsChart } from "~/components/TimeseriesCharts/TotalDuplicatedBlobsChart";
import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
} from "~/components/TimeseriesCharts/colors";
import { toSingleDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import { BlobsChart, getBlobMetricQuery, useBlobMetric } from "./BlobsChart";
import { buildPeriodAverageCard } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { combineSelection, fillEmptyPeriods } from "./helpers/datasets";
import type { AggregatedMetrics } from "./helpers/metrics";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const TOTAL_BLOBS_DESCRIPTION =
  "The number of blobs in the selected scope. Repeated blobs are counted each time they appear.";

const TOTAL_BLOBS_BAR_DESCRIPTION =
  "The bar shows the unique blobs, which first appear in the selected period, and the duplicated blobs, which appeared before. Blobs are identified by their versioned hashes.";

const TOTAL_BLOBS_FILTER_DESCRIPTION =
  "A blob that first appears in transactions of two selected categories or rollups is a unique blob in each of them.";

// The count that the bar of the Avg. Blobs card shows for each period.
const PERIOD_METRICS = ["totalBlobs"] as const;

/**
 * A bar with the unique and the duplicated blobs of all the blobs. The
 * duplicated blobs are the total blobs minus the unique blobs. The bar loads
 * while the stats load. It is not there when a value is not known.
 */
function BlobsDistribution({ metrics }: { metrics?: AggregatedMetrics }) {
  if (!metrics) {
    return <MetricDistributionSkeleton partCount={2} />;
  }

  const { totalUniqueBlobs, totalBlobs } = metrics;

  if (totalUniqueBlobs === undefined || !totalBlobs) {
    return null;
  }

  return (
    <MetricDistribution
      ariaLabel="Unique and duplicated blobs"
      unit="blobs"
      parts={[
        {
          label: "Unique",
          value: totalUniqueBlobs,
          color: GLOBAL_MAIN_SERIES_COLOR,
        },
        {
          label: "Duplicated",
          value: Math.max(totalBlobs - totalUniqueBlobs, 0),
          color: GLOBAL_SECONDARY_SERIES_COLOR,
        },
      ]}
    />
  );
}

function buildTotalBlobsCard({
  metrics,
  isFiltered,
}: StatsSectionProps): MetricsSectionCard {
  return {
    name: "Total Blobs",
    description: [
      TOTAL_BLOBS_DESCRIPTION,
      TOTAL_BLOBS_BAR_DESCRIPTION,
      ...(isFiltered ? [TOTAL_BLOBS_FILTER_DESCRIPTION] : []),
    ].join(" "),
    metric: { primary: { value: metrics?.totalBlobs } },
    footer: <BlobsDistribution metrics={metrics} />,
  };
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
  props: StatsSectionProps,
  periods?: TimeseriesDataset
): MetricsSectionCard[] {
  const { variant, metrics, categorized, global } = props;
  const isDetail = variant === "detail";
  const isPeriodsLoading =
    !metrics || categorized.isLoading || global.isLoading;

  return [
    buildTotalBlobsCard(props),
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
      name: "Total Blob Size",
      description: "The total size of blobs, including padding bytes.",
      metric: { primary: { value: metrics?.totalBlobSize, type: "bytes" } },
    },
  ];
}

/**
 * The cards of the Duplicated Blobs page. The overview shows the cards of
 * all the views, and the Blobs view has the Total Blobs card there.
 */
function getDuplicatedBlobsCards(
  props: StatsSectionProps
): MetricsSectionCard[] {
  return props.variant === "detail" ? [buildTotalBlobsCard(props)] : [];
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
        {
          page: "total-duplicated-blobs",
          cards: getDuplicatedBlobsCards(props),
          chart: (
            <TotalDuplicatedBlobsChart
              {...buildChartProps(
                variant,
                categorized,
                "total-duplicated-blobs"
              )}
            />
          ),
        },
      ]}
    />
  );
};
