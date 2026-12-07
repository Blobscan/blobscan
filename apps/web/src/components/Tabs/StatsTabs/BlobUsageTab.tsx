import type { FC } from "react";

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
import {
  BLOB_USAGE_RANGES,
  getUsagePositionOnDistribution,
  getUsageRangeIndex,
} from "~/components/TimeseriesCharts/blob-usage-ranges";
import { TooltipContent } from "~/components/Tooltip";
import { calculatePercentage, formatShare } from "~/utils";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useDistributionQuery } from "./helpers/datasets";
import type { StatsSectionProps } from "./types";

/** A bar with the blobs in each usage size range, and the average. */
function BlobUsageDistribution({
  metrics,
  isFiltered,
}: {
  metrics?: AggregatedMetrics;
  isFiltered: boolean;
}) {
  if (!metrics) {
    return (
      <MetricDistributionSkeleton
        partCount={BLOB_USAGE_RANGES.length}
        hasMarker
      />
    );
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
  const { totalBlobUsageSize, totalBlobSize } = metrics;
  const avgUsage =
    totalBlobUsageSize !== undefined && totalBlobSize
      ? Number(totalBlobUsageSize) / Number(totalBlobSize)
      : undefined;
  const avgPosition =
    avgUsage !== undefined
      ? getUsagePositionOnDistribution(rangeCounts, avgUsage)
      : undefined;

  return (
    <MetricDistribution
      ariaLabel="Blobs in each usage size range"
      unit="blobs"
      parts={BLOB_USAGE_RANGES.map(({ label, color }, i) => ({
        label,
        value: rangeCounts[i] ?? 0,
        color,
      }))}
      marker={
        avgUsage !== undefined && avgPosition !== undefined
          ? {
              label: `Avg. ${formatShare(avgUsage, 1)}`,
              position: avgPosition,
              // The bar has no usage axis. The tooltip tells where the marker
              // is, so that a reader does not read the bar as a usage scale.
              tooltip: (
                <TooltipContent heading="Avg. usage size">
                  {formatShare(avgUsage, 1)} of the blob size. The marker is in
                  the segment of the{" "}
                  {BLOB_USAGE_RANGES[getUsageRangeIndex(avgUsage)]?.label}{" "}
                  range.
                </TooltipContent>
              ),
            }
          : undefined
      }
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

function getBlobUsageCards({
  metrics,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const { totalBlobUsageSize, totalBlobSize } = metrics ?? {};

  return [
    {
      name: "Total Blob Usage Size",
      description:
        "The total size of blob data after trailing zero bytes are removed. The bar compares this size with the full size of the blobs.",
      metric: {
        primary: { value: totalBlobUsageSize, type: "bytes" },
        secondary:
          totalBlobUsageSize !== undefined && totalBlobSize
            ? {
                value: calculatePercentage(totalBlobUsageSize, totalBlobSize, {
                  decimals: 2,
                }),
                type: "percentage",
              }
            : undefined,
      },
      footer: <BlobUsageProgress metrics={metrics} />,
    },
    {
      name: "Avg. Blob Usage Size",
      description:
        "The average blob size after trailing zero bytes are removed.",
      metric: {
        primary: { value: metrics?.avgBlobUsageSize, type: "bytes" },
      },
    },
    {
      name: "Blob Usage Distribution",
      description:
        "The number of blobs in each usage size range, and their share of all the blobs. The usage size shows how full a blob is, not how much of its data is useful to an application. The marker shows the average usage size.",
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

  return (
    <MetricsSectionLayout
      cards={getBlobUsageCards(props)}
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
