import type { FC } from "react";
import { useMemo } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";
import { TotalBlobUsageSizeChart } from "~/components/TimeseriesCharts/TotalBlobUsageSizeChart";
import { BLOB_USAGE_RANGES } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { TooltipContent } from "~/components/Tooltip";
import { calculatePercentage, formatBytes } from "~/utils";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useDistributionQuery } from "./helpers/datasets";
import {
  formatPeriod,
  getPeriodName,
  getPeriodUsageExtremes,
} from "./helpers/usage";
import type { PeriodUsage, PeriodUsageExtremes } from "./helpers/usage";
import type { StatsSectionProps } from "./types";

/** A bar with the blobs in each usage size range. */
function BlobUsageDistribution({
  metrics,
  isFiltered,
}: {
  metrics?: AggregatedMetrics;
  isFiltered: boolean;
}) {
  if (!metrics) {
    return <MetricDistributionSkeleton partCount={BLOB_USAGE_RANGES.length} />;
  }

  const counts = BLOB_USAGE_RANGES.map(
    ({ totalMetric }) => metrics[totalMetric]
  );

  // The ranges of a selection are unknown when a selected row has blobs with
  // no range counts (see useAggregateOverallStats). Without a selection, the
  // ranges are unknown until the backfill of the range counts is done.
  if (counts.some((count) => count === undefined)) {
    return (
      <div className="text-sm text-contentTertiary-light dark:text-contentTertiary-dark">
        {isFiltered ? "No data for the selected filters" : "No data"}
      </div>
    );
  }

  const rangeCounts = counts.map((count) => count ?? 0);

  return (
    <MetricDistribution
      ariaLabel="Blobs in each usage size range"
      unit="blobs"
      parts={BLOB_USAGE_RANGES.map(({ label, color }, i) => ({
        label,
        value: rangeCounts[i] ?? 0,
        color,
      }))}
    />
  );
}

/**
 * A bar with the bytes of blob data that blobs use, out of the full size of
 * the blobs. The end of the used part is the average usage of the blobs.
 */
function BlobUsageProgress({ metrics }: { metrics?: AggregatedMetrics }) {
  if (!metrics) {
    return <MetricProgressBarSkeleton />;
  }

  const { totalBlobUsageSize, totalBlobSize } = metrics;

  if (totalBlobUsageSize === undefined || !totalBlobSize) {
    return null;
  }

  return (
    <MetricProgressBar
      type="bytes"
      value={Number(totalBlobUsageSize)}
      total={Number(totalBlobSize)}
      ariaLabel="Blob usage size"
    />
  );
}

/** The tooltip of a min. or max. marker: the average and its period. */
function PeriodUsageTooltip({
  heading,
  usage,
  granularity,
}: {
  heading: string;
  usage: PeriodUsage;
  granularity: PeriodUsageExtremes["granularity"];
}) {
  return (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatBytes(usage.value)}
      </span>{" "}
      per blob {formatPeriod(usage.at, granularity)}
    </TooltipContent>
  );
}

/**
 * A bar with the average usage size of a blob, out of the size of a blob.
 * Markers show the lowest and the highest average of one period of the time
 * frame, when they are given.
 */
function AvgBlobUsageProgress({
  metrics,
  extremes,
  hasMarkers,
}: {
  metrics?: AggregatedMetrics;
  extremes?: PeriodUsageExtremes;
  hasMarkers: boolean;
}) {
  if (!metrics) {
    return <MetricProgressBarSkeleton hasMarker={hasMarkers} />;
  }

  const { avgBlobUsageSize, totalBlobSize, totalBlobs } = metrics;

  if (avgBlobUsageSize === undefined || !totalBlobSize || !totalBlobs) {
    return null;
  }

  // The size of a blob. It comes from the totals, so it is also correct when
  // a fork changes the blob size in the time frame.
  const blobSize = Number(totalBlobSize) / totalBlobs;
  const periodName = getPeriodName(extremes?.granularity);

  return (
    <MetricProgressBar
      type="bytes"
      value={avgBlobUsageSize}
      total={blobSize}
      markers={
        extremes
          ? [
              {
                label: "Min",
                value: extremes.min.value,
                tooltip: (
                  <PeriodUsageTooltip
                    heading={`Lowest ${periodName} average`}
                    usage={extremes.min}
                    granularity={extremes.granularity}
                  />
                ),
              },
              {
                label: "Max",
                value: extremes.max.value,
                tooltip: (
                  <PeriodUsageTooltip
                    heading={`Highest ${periodName} average`}
                    usage={extremes.max}
                    granularity={extremes.granularity}
                  />
                ),
              },
            ]
          : undefined
      }
      ariaLabel="Average blob usage size"
    />
  );
}

function getBlobUsageCards(
  { variant, metrics, isFiltered }: StatsSectionProps,
  extremes?: PeriodUsageExtremes
): MetricCardProps[] {
  // The overview cards are all-time values, but its charts show only the
  // last days. Thus only a detail page has the periods of its cards.
  const isDetail = variant === "detail";

  const { totalBlobUsageSize, totalBlobSize } = metrics ?? {};

  return [
    {
      name: "Blob Usage",
      description:
        "The total size of blob data after trailing zero bytes are removed, as a percentage of the full size of the blobs. The bar shows both sizes.",
      metric: {
        primary: {
          // Null shows that the share is unavailable. Undefined loads it.
          value: metrics
            ? totalBlobUsageSize !== undefined && totalBlobSize
              ? calculatePercentage(totalBlobUsageSize, totalBlobSize, {
                  decimals: 2,
                })
              : null
            : undefined,
          type: "percentage",
        },
      },
      footer: <BlobUsageProgress metrics={metrics} />,
    },
    {
      name: "Avg. Blob Usage Size",
      description: isDetail
        ? "The average blob size after trailing zero bytes are removed. The bar compares it with the full size of a blob. The markers show the lowest and the highest average of one period of the time frame."
        : "The average blob size after trailing zero bytes are removed.",
      metric: {
        primary: { value: metrics?.avgBlobUsageSize, type: "bytes" },
      },
      footer: isDetail ? (
        <AvgBlobUsageProgress
          metrics={metrics}
          extremes={extremes}
          hasMarkers
        />
      ) : undefined,
    },
    {
      name: "Blob Usage Distribution",
      description:
        "The number of blobs in each usage size range, and their share of all the blobs. The usage size shows how full a blob is, not how much of its data is useful to an application.",
      footer: (
        <BlobUsageDistribution metrics={metrics} isFiltered={isFiltered} />
      ),
      // The legend of the distribution needs the width of two cards.
      className: "sm:col-span-2",
    },
  ];
}

export const BlobUsageTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized } = props;
  const distribution = useDistributionQuery(props);
  const categorizedDatasets = categorized.datasets;
  const extremes = useMemo(
    () =>
      variant === "detail"
        ? getPeriodUsageExtremes(categorizedDatasets)
        : undefined,
    [variant, categorizedDatasets]
  );

  return (
    <MetricsSectionLayout
      cards={getBlobUsageCards(props, extremes)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <TotalBlobUsageSizeChart
        {...buildChartProps(variant, categorized, "blob-usage")}
      />
      <BlobUsageSizeDistributionChart
        {...buildChartProps(variant, distribution, "blob-usage")}
      />
    </MetricsSectionLayout>
  );
};
