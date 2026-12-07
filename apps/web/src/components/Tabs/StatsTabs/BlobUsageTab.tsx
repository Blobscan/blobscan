import type { FC } from "react";
import { useMemo } from "react";

import {
  MetricDistribution,
  MetricDistributionSkeleton,
} from "~/components/Cards/MetricDistribution";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";
import { TotalBlobUsageSizeChart } from "~/components/TimeseriesCharts/TotalBlobUsageSizeChart";
import { BLOB_USAGE_RANGES } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { TooltipContent } from "~/components/Tooltip";
import { findBestBytesUnit, formatBytesInWords, formatShare } from "~/utils";
import { buildChartProps } from "./helpers/charts";
import { useDistributionQuery } from "./helpers/datasets";
import { formatPeriod, getPeriodName } from "./helpers/periods";
import { getPeriodUsageExtremes } from "./helpers/usage";
import type { PeriodUsage, PeriodUsageExtremes } from "./helpers/usage";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsQuery, StatsSectionProps } from "./types";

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

/**
 * The tooltip of the lowest or the highest average: the average, its share of
 * the size of a blob, and its period. The average has the byte unit of the
 * size of a blob, the same as the bar, with the name of the unit written out.
 */
function PeriodUsageTooltip({
  heading,
  usage,
  blobSize,
  granularity,
}: {
  heading: string;
  usage: PeriodUsage;
  blobSize: number;
  granularity: PeriodUsageExtremes["granularity"];
}) {
  return (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatBytesInWords(usage.value, {
          unit: findBestBytesUnit(blobSize),
        })}
      </span>{" "}
      per blob ({formatShare(usage.value, blobSize)}){" "}
      {formatPeriod(usage.at, granularity)}
    </TooltipContent>
  );
}

/**
 * A bar with the average usage size of a blob, out of the size of a blob. On
 * a detail page, markers show the lowest and the highest averages of one
 * period of the time frame.
 */
function AvgBlobUsageProgress({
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
  const marker = (
    label: "Min" | "Max",
    heading: string,
    usage: PeriodUsage
  ) => ({
    label,
    value: usage.value,
    tooltip: (
      <PeriodUsageTooltip
        heading={heading}
        usage={usage}
        blobSize={blobSize}
        granularity={extremes?.granularity}
      />
    ),
  });
  // When the lowest and the highest averages are the same, for example with
  // only one period, the markers are not shown, the same as a range bar.
  const markers =
    extremes && extremes.min.value !== extremes.max.value
      ? [
          marker("Min", `Lowest ${periodName} average`, extremes.min),
          marker("Max", `Highest ${periodName} average`, extremes.max),
        ]
      : undefined;

  return (
    <MetricProgressBar
      type="bytes"
      value={avgBlobUsageSize}
      total={blobSize}
      markers={markers}
      ariaLabel="Average blob usage size"
    />
  );
}

function getBlobUsageViews(
  { variant, metrics, isFiltered, categorized }: StatsSectionProps,
  distribution: StatsQuery,
  extremes: PeriodUsageExtremes | undefined
): StatsChartView[] {
  const { totalBlobUsageSize, totalBlobSize } = metrics ?? {};
  const sizeCards: MetricsSectionCard[] = [
    {
      name: "Total Blob Usage",
      description:
        "The total size of blob data after trailing zero bytes are removed. The bar compares it with the full size of the blobs.",
      metric: {
        primary: {
          value: totalBlobUsageSize,
          type: "bytes",
          // The unit of the bar under the value.
          byteUnit: totalBlobSize
            ? findBestBytesUnit(totalBlobSize)
            : undefined,
        },
      },
      footer: <BlobUsageProgress metrics={metrics} />,
    },
    {
      name: "Avg. Blob Usage",
      description:
        variant === "detail"
          ? "The average blob size after trailing zero bytes are removed, in the time frame. The bar compares it with the full size of a blob. The markers show the lowest and the highest averages of one period of the time frame."
          : "The average blob size after trailing zero bytes are removed, for all time. The bar compares it with the full size of a blob.",
      metric: {
        primary: {
          value: metrics?.avgBlobUsageSize,
          type: "bytes",
          // The unit of the bar under the value: the unit of a blob size.
          byteUnit:
            totalBlobSize && metrics?.totalBlobs
              ? findBestBytesUnit(Number(totalBlobSize) / metrics.totalBlobs)
              : undefined,
        },
      },
      footer: (
        <AvgBlobUsageProgress
          metrics={metrics}
          extremes={extremes}
          // On a detail page, the markers come from the periods of the charts.
          isLoading={variant === "detail" && categorized.isLoading}
        />
      ),
    },
  ];

  return [
    {
      page: "total-blob-usage-size",
      cards: sizeCards,
      chart: (
        <TotalBlobUsageSizeChart
          {...buildChartProps(variant, categorized, "total-blob-usage-size")}
        />
      ),
    },
    {
      page: "blob-usage-size-distribution",
      cards: [
        {
          name: "Blob Usage Distribution",
          description:
            "The number of blobs in each usage size range, and their share of all the blobs. The usage size shows how full a blob is, not how much of its data is useful to an application.",
          footer: (
            <BlobUsageDistribution metrics={metrics} isFiltered={isFiltered} />
          ),
          // The legend of the distribution needs the width of two cards.
          isWide: true,
        },
      ],
      chart: (
        <BlobUsageSizeDistributionChart
          {...buildChartProps(
            variant,
            distribution,
            "blob-usage-size-distribution"
          )}
        />
      ),
    },
  ];
}

export const BlobUsageTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized, page } = props;
  const distribution = useDistributionQuery(props);
  // Only a detail page has the periods of its time frame. The overview cards
  // are all-time values, and its charts show only the last days.
  const usageDatasets = variant === "detail" ? categorized.datasets : undefined;
  const extremes = useMemo(
    () => getPeriodUsageExtremes(usageDatasets),
    [usageDatasets]
  );

  return (
    <StatsViewsLayout
      variant={variant}
      views={getBlobUsageViews(props, distribution, extremes)}
      page={page}
    />
  );
};
