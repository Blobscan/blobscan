import type { FC } from "react";
import { useMemo } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import { MetricProgressBarSkeleton } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";
import { TotalBlobUsageSizeChart } from "~/components/TimeseriesCharts/TotalBlobUsageSizeChart";
import { BLOB_USAGE_RANGES } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { TooltipContent } from "~/components/Tooltip";
import { useTimeseriesQuery } from "~/hooks/useTimeseriesQuery";
import type { TimeseriesMetric } from "~/types";
import { calculatePercentage, formatBytes, formatShare } from "~/utils";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useDistributionQuery } from "./helpers/datasets";
import {
  formatPeriod,
  getPeriodName,
  getPeriodTotalUsageStats,
  getPeriodUsageExtremes,
  PERIOD_USAGE_METRICS,
} from "./helpers/usage";
import type {
  PeriodTotalUsageStats,
  PeriodUsage,
  PeriodUsageExtremes,
} from "./helpers/usage";
import type { StatsSectionProps } from "./types";

const ALL_TIME_USAGE_METRICS: [TimeseriesMetric, ...TimeseriesMetric[]] = [
  ...PERIOD_USAGE_METRICS,
];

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
 * A range bar with the total usage size of the periods. The band goes from
 * the period with the lowest total to the period with the highest total, and
 * the dot is the average total of a period. The scale goes up to the largest
 * full size of the blobs of one period, which is the most that one period
 * could use.
 */
function BlobUsageRange({
  stats,
  isLoading,
}: {
  stats?: PeriodTotalUsageStats;
  isLoading: boolean;
}) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (!stats || !stats.maxBlobSize) {
    return null;
  }

  const periodName = getPeriodName(stats.granularity);

  return (
    <MetricRangeBar
      type="bytes"
      value={stats.average}
      valueLabel={`Average ${periodName} usage`}
      total={stats.maxBlobSize}
      labelFormat="amount"
      range={{
        min: {
          label: "Min",
          value: stats.min.value,
          tooltip: (
            <PeriodUsageTooltip
              heading={`Lowest ${periodName} usage`}
              usage={stats.min}
              granularity={stats.granularity}
            />
          ),
        },
        max: {
          label: "Max",
          value: stats.max.value,
          tooltip: (
            <PeriodUsageTooltip
              heading={`Highest ${periodName} usage`}
              usage={stats.max}
              granularity={stats.granularity}
            />
          ),
        },
      }}
      ariaLabel="Blob usage size of each period"
    />
  );
}

/**
 * The tooltip of the lowest or the highest value of a period: the value and
 * its period. With the size of a blob, the value is an average per blob, and
 * the tooltip also shows its share of the size of a blob.
 */
function PeriodUsageTooltip({
  heading,
  usage,
  blobSize,
  granularity,
}: {
  heading: string;
  usage: PeriodUsage;
  blobSize?: number;
  granularity: PeriodUsageExtremes["granularity"];
}) {
  return (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatBytes(usage.value)}
      </span>{" "}
      {blobSize !== undefined &&
        `per blob (${formatShare(usage.value, blobSize)}) `}
      {formatPeriod(usage.at, granularity)}
    </TooltipContent>
  );
}

/**
 * A range bar with the average usage size of a blob, on a scale from 0 to
 * the size of a blob. The band goes from the lowest to the highest average
 * of one period, when they are known.
 */
function AvgBlobUsageRange({
  metrics,
  extremes,
  isLoading,
}: {
  metrics?: AggregatedMetrics;
  extremes?: PeriodUsageExtremes;
  isLoading: boolean;
}) {
  if (!metrics || isLoading) {
    return <MetricProgressBarSkeleton />;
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
    <MetricRangeBar
      type="bytes"
      value={avgBlobUsageSize}
      valueLabel="Average"
      total={blobSize}
      range={
        extremes
          ? {
              min: {
                label: "Min",
                value: extremes.min.value,
                tooltip: (
                  <PeriodUsageTooltip
                    heading={`Lowest ${periodName} average`}
                    usage={extremes.min}
                    blobSize={blobSize}
                    granularity={extremes.granularity}
                  />
                ),
              },
              max: {
                label: "Max",
                value: extremes.max.value,
                tooltip: (
                  <PeriodUsageTooltip
                    heading={`Highest ${periodName} average`}
                    usage={extremes.max}
                    blobSize={blobSize}
                    granularity={extremes.granularity}
                  />
                ),
              },
            }
          : undefined
      }
      ariaLabel="Average blob usage size"
    />
  );
}

/** The usage of each period, for the range bars. */
type PeriodUsageData = {
  extremes?: PeriodUsageExtremes;
  totals?: PeriodTotalUsageStats;
  isLoading: boolean;
};

function getBlobUsageCards(
  { variant, metrics, isFiltered }: StatsSectionProps,
  { extremes, totals, isLoading }: PeriodUsageData
): MetricCardProps[] {
  const isDetail = variant === "detail";
  const { totalBlobUsageSize, totalBlobSize } = metrics ?? {};

  return [
    {
      name: "Blob Usage",
      description: isDetail
        ? "The total size of blob data after trailing zero bytes are removed, in the time frame. The second value is its percentage of the full size of the blobs. The band goes from the lowest to the highest total of one period of the time frame. The dot is the average total of a period. The bar ends at the largest full size of the blobs of one period."
        : "The total size of blob data after trailing zero bytes are removed, for all time. The second value is its percentage of the full size of the blobs. The band goes from the lowest to the highest daily total. The dot is the average daily total. The bar ends at the largest full size of the blobs of one day.",
      metric: {
        primary: { value: totalBlobUsageSize, type: "bytes" },
        secondary:
          totalBlobUsageSize !== undefined && totalBlobSize
            ? {
                value: calculatePercentage(totalBlobUsageSize, totalBlobSize, {
                  decimals: 2,
                }),
                type: "percentage",
                label: "of blob size",
              }
            : undefined,
      },
      footer: <BlobUsageRange stats={totals} isLoading={isLoading} />,
    },
    {
      name: "Avg. Blob Usage Size",
      description: isDetail
        ? "The average blob size after trailing zero bytes are removed, in the time frame. The bar compares it with the full size of a blob. The band goes from the lowest to the highest average of one period of the time frame."
        : "The average blob size after trailing zero bytes are removed, for all time. The bar compares it with the full size of a blob. The band goes from the lowest to the highest daily average.",
      metric: {
        primary: { value: metrics?.avgBlobUsageSize, type: "bytes" },
      },
      footer: (
        <AvgBlobUsageRange
          metrics={metrics}
          extremes={extremes}
          isLoading={isLoading}
        />
      ),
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
  const isOverview = variant === "overview";
  const distribution = useDistributionQuery(props);
  // The overview cards are all-time values, but its charts show only the
  // last days. Thus the overview gets the daily usage of all time for the
  // range bars. A detail page uses the periods of its charts.
  const allTime = useTimeseriesQuery({
    metrics: ALL_TIME_USAGE_METRICS,
    timeFrame: "All",
    granularity: "day",
    enabled: isOverview,
  });
  const usageDatasets = isOverview ? allTime.data : categorized.datasets;
  const extremes = useMemo(
    () => getPeriodUsageExtremes(usageDatasets),
    [usageDatasets]
  );
  const totals = useMemo(
    () => getPeriodTotalUsageStats(usageDatasets),
    [usageDatasets]
  );

  return (
    <MetricsSectionLayout
      cards={getBlobUsageCards(props, {
        extremes,
        totals,
        isLoading: isOverview ? allTime.isLoading : categorized.isLoading,
      })}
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
