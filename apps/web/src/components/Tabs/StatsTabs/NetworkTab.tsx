import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { BlobSpaceUtilizationChart } from "~/components/TimeseriesCharts/BlobSpaceUtilizationChart";
import { TotalBlobGasComparisonChart } from "~/components/TimeseriesCharts/TotalBlobGasComparisonChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import type { AggregatedMetrics } from "~/hooks/useAggregateOverallStats";
import { calculatePercentage } from "~/utils";
import { difference, markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { useUtilizationQuery } from "./helpers/datasets";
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

function getNetworkCards({
  metrics,
  gasPerBlob,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const targetUtilization = toPercentage(metrics?.blobSpaceTargetUtilization);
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
      name: "Total Blob Gas Used",
      description:
        "The total blob gas used. Blob gas is separate from execution gas.",
      metric: { primary: { value: blobGasUsed } },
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

export const NetworkTab: FC<StatsSectionProps> = function (props) {
  const { global, isFiltered } = props;
  const utilization = useUtilizationQuery(props);

  return (
    <MetricsSectionLayout cards={getNetworkCards(props)}>
      <TotalBlocksChart
        {...buildChartProps(global, "total-blocks", {
          isNetworkWide: isFiltered,
        })}
      />
      <TotalBlobGasComparisonChart
        {...buildChartProps(global, "total-blob-gas-used-comparison", {
          isNetworkWide: isFiltered,
        })}
      />
      <BlobSpaceUtilizationChart
        {...buildChartProps(utilization, "blob-space-utilization")}
      />
    </MetricsSectionLayout>
  );
};
