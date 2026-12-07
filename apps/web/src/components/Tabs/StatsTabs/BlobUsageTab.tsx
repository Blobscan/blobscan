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
import { BLOB_USAGE_RANGES } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { calculatePercentage } from "~/utils";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useDistributionQuery } from "./helpers/datasets";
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

function getBlobUsageCards({
  metrics,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const { totalBlobUsageSize, totalBlobSize } = metrics ?? {};

  return [
    {
      name: "Total Blob Usage Size",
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
      description:
        "The average blob size after trailing zero bytes are removed.",
      metric: {
        primary: { value: metrics?.avgBlobUsageSize, type: "bytes" },
      },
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
