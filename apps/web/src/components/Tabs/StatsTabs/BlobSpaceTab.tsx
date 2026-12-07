import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import { BlobSpaceUtilizationChart } from "~/components/TimeseriesCharts/BlobSpaceUtilizationChart";
import { TotalBlobGasComparisonChart } from "~/components/TimeseriesCharts/TotalBlobGasComparisonChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { difference, markNetworkWide } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useUtilizationQuery } from "./helpers/datasets";
import type { StatsSectionProps } from "./types";

function toBlobCount(blobGas: bigint | undefined, gasPerBlob: bigint) {
  return blobGas === undefined ? undefined : Number(blobGas / gasPerBlob);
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
    return <MetricProgressBarSkeleton />;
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
      markers={
        target !== undefined
          ? [{ label: "Target", value: target, isUsedCompared: true }]
          : undefined
      }
      ariaLabel="Blob space"
    />
  );
}

function getBlobSpaceCards({
  metrics,
  gasPerBlob,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const calldataGasUsed = metrics?.totalBlobAsCalldataGasUsed;
  const blobGasUsed = metrics?.totalBlobGasUsed;

  return [
    markNetworkWide(
      {
        name: "Total Blocks",
        description: "The number of blocks that contain blob transactions.",
        metric: { primary: { value: metrics?.totalBlocks } },
      },
      isFiltered
    ),
    {
      name: "Blob Space Utilization",
      description:
        "The number of blobs that the blob gas used can hold. The bar compares it with the blob gas limit and the blob gas target of all the blocks, in blobs. With a filter, it is the part of the blob space that the selection used.",
      metric: {
        primary: {
          value:
            metrics && gasPerBlob
              ? toBlobCount(metrics.totalBlobGasUsed, gasPerBlob) ?? null
              : undefined,
          // The same short format as the bar under the value.
          numberFormatOpts: {
            notation: "compact",
            compactDisplay: "short",
            maximumFractionDigits: 2,
          },
        },
      },
      footer: <BlobSpaceProgress metrics={metrics} gasPerBlob={gasPerBlob} />,
    },
    {
      name: "Total Gas Saved",
      description:
        "The estimated gas needed to send blob data as calldata, minus the blob gas used.",
      metric: {
        primary: {
          value: difference(calldataGasUsed, blobGasUsed),
        },
      },
    },
  ];
}

export const BlobSpaceTab: FC<StatsSectionProps> = function (props) {
  const { variant, global, isFiltered, markers } = props;
  const utilization = useUtilizationQuery(props);

  return (
    <MetricsSectionLayout
      cards={getBlobSpaceCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <TotalBlocksChart
        {...buildChartProps(variant, global, "blob-space", {
          isNetworkWide: isFiltered,
        })}
      />
      <BlobSpaceUtilizationChart
        {...buildChartProps(variant, utilization, "blob-space")}
        markers={variant === "detail" ? markers : undefined}
      />
      <TotalBlobGasComparisonChart
        {...buildChartProps(variant, global, "blob-space", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
