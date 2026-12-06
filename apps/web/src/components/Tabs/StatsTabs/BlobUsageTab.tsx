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
import { BlobSpaceUtilizationChart } from "~/components/TimeseriesCharts/BlobSpaceUtilizationChart";
import { BlobUsageSizeDistributionChart } from "~/components/TimeseriesCharts/BlobUsageSizeDistributionChart";
import { TotalBlobSizeChart } from "~/components/TimeseriesCharts/TotalBlobSizeChart";
import { TotalBlobUsageSizeChart } from "~/components/TimeseriesCharts/TotalBlobUsageSizeChart";
import {
  BLOB_USAGE_RANGES,
  getUsagePositionOnDistribution,
  getUsageRangeIndex,
} from "~/components/TimeseriesCharts/blob-usage-ranges";
import { TooltipContent } from "~/components/Tooltip";
import type { AggregatedMetrics } from "~/hooks/useAggregateOverallStats";
import { calculatePercentage, formatShare } from "~/utils";
import { buildChartProps } from "./helpers/charts";
import { addSelectionUtilization, combineSelection } from "./helpers/datasets";
import type { StatsSectionProps } from "./types";

function toBlobCount(blobGas: bigint | undefined, gasPerBlob: bigint) {
  return blobGas === undefined ? undefined : Number(blobGas / gasPerBlob);
}

function toPercentage(share: number | undefined) {
  return share !== undefined
    ? calculatePercentage(share, 1, { decimals: 2 })
    : undefined;
}

/** A bar with the blobs of the blob space that were used, and the target. */
function BlobSpaceProgress({
  metrics,
  gasPerBlob,
}: {
  metrics?: AggregatedMetrics;
  gasPerBlob?: bigint;
}) {
  if (!metrics || !gasPerBlob) {
    return <MetricProgressBarSkeleton hasMarker />;
  }

  const used = toBlobCount(metrics.totalBlobGasUsed, gasPerBlob);
  const limit = toBlobCount(metrics.totalBlobGasLimit, gasPerBlob);
  const target = toBlobCount(metrics.totalBlobGasTarget, gasPerBlob);

  if (used === undefined || !limit) {
    return null;
  }

  return (
    <MetricProgressBar
      value={used}
      total={limit}
      unit="blobs"
      marker={
        target !== undefined ? { label: "Target", value: target } : undefined
      }
      ariaLabel="Blob space"
    />
  );
}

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

function getBlobUsageCards({
  metrics,
  blobSize,
  gasPerBlob,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const avgBlobUsageSize = metrics?.avgBlobUsageSize;
  const targetUtilization = toPercentage(metrics?.blobSpaceTargetUtilization);

  return [
    {
      name: "Total Blob Size",
      description: "The total size of blobs, including padding bytes.",
      metric: { primary: { value: metrics?.totalBlobSize, type: "bytes" } },
    },
    {
      name: "Total Blob Usage Size",
      description:
        "The total size of blob data after trailing zero bytes are removed.",
      metric: {
        primary: { value: metrics?.totalBlobUsageSize, type: "bytes" },
      },
    },
    {
      name: "Avg. Blob Usage Size",
      description:
        "The average blob size after trailing zero bytes are removed. The percentage compares this size with the full blob size.",
      metric: {
        primary: { value: avgBlobUsageSize, type: "bytes" },
        secondary:
          blobSize && avgBlobUsageSize
            ? {
                value: calculatePercentage(avgBlobUsageSize, blobSize, {
                  decimals: 2,
                }),
                type: "percentage",
              }
            : undefined,
      },
    },
    {
      name: "Blob Space Utilization",
      description:
        "The blob gas used as a percentage of the blob gas limit of all the blocks. The second value compares the blob gas used with the blob gas target. With a filter, it is the part of the blob space that the selection used.",
      metric: {
        primary: {
          value: toPercentage(metrics?.blobSpaceUtilization),
          type: "percentage",
        },
        secondary:
          targetUtilization !== undefined
            ? {
                value: targetUtilization,
                type: "percentage",
                label: "of target",
              }
            : undefined,
      },
      footer: <BlobSpaceProgress metrics={metrics} gasPerBlob={gasPerBlob} />,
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

/**
 * The datasets of the blob space charts. Without a filter, the charts use the
 * network-wide data. With a filter, they use the data of the selection: the
 * blob usage ranges add up the selected rows, and the utilization divides
 * their blob gas used by the blob gas limit of the network.
 */
function useBlobSpaceQueries({
  categorized,
  global,
  isFiltered,
}: StatsSectionProps) {
  const { datasets: categorizedDatasets, isLoading: isCategorizedLoading } =
    categorized;
  const { datasets: globalDatasets, isLoading: isGlobalLoading } = global;

  return useMemo(() => {
    const globalQuery = {
      datasets: globalDatasets,
      isLoading: isGlobalLoading,
    };

    if (!isFiltered) {
      return { distribution: globalQuery, utilization: globalQuery };
    }

    const selection = combineSelection(categorizedDatasets);
    const globalDataset = Array.isArray(globalDatasets)
      ? globalDatasets[0]
      : globalDatasets;

    return {
      distribution: { datasets: selection, isLoading: isCategorizedLoading },
      utilization: {
        datasets:
          selection && globalDataset
            ? addSelectionUtilization(selection, globalDataset)
            : undefined,
        isLoading: isCategorizedLoading || isGlobalLoading,
      },
    };
  }, [
    categorizedDatasets,
    isCategorizedLoading,
    globalDatasets,
    isGlobalLoading,
    isFiltered,
  ]);
}

export const BlobUsageTab: FC<StatsSectionProps> = function (props) {
  const { categorized } = props;
  const { distribution, utilization } = useBlobSpaceQueries(props);

  return (
    <MetricsSectionLayout cards={getBlobUsageCards(props)}>
      <TotalBlobSizeChart
        {...buildChartProps(categorized, "total-blob-size")}
      />
      <TotalBlobUsageSizeChart
        {...buildChartProps(categorized, "total-blob-usage-size")}
      />
      <BlobSpaceUtilizationChart
        {...buildChartProps(utilization, "blob-space-utilization")}
      />
      <BlobUsageSizeDistributionChart
        {...buildChartProps(distribution, "blob-usage-size-distribution")}
      />
    </MetricsSectionLayout>
  );
};
