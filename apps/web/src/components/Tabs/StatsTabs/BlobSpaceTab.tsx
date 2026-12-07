import type { FC } from "react";

import {
  MetricProgressBar,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import type { AggregatedMetrics } from "~/components/Tabs/StatsTabs/helpers/metrics";
import { BlobSpaceUtilizationChart } from "~/components/TimeseriesCharts/BlobSpaceUtilizationChart";
import { TotalBlobGasComparisonChart } from "~/components/TimeseriesCharts/TotalBlobGasComparisonChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { difference, markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { useUtilizationQuery } from "./helpers/datasets";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsQuery, StatsSectionProps } from "./types";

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

function getBlobSpaceViews(
  props: StatsSectionProps,
  utilization: StatsQuery
): StatsChartView[] {
  const { variant, metrics, gasPerBlob, global, isFiltered, markers } = props;
  const calldataGasUsed = metrics?.totalBlobAsCalldataGasUsed;
  const blobGasUsed = metrics?.totalBlobGasUsed;

  return [
    {
      page: "blob-space-utilization",
      cards: [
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
            },
          },
          footer: (
            <BlobSpaceProgress metrics={metrics} gasPerBlob={gasPerBlob} />
          ),
          // The card with a bar is in a row of its own. A card without a bar
          // in that row would grow to its height.
          endsRow: true,
        },
      ],
      chart: (
        <BlobSpaceUtilizationChart
          {...buildChartProps(variant, utilization, "blob-space-utilization")}
          markers={variant === "detail" ? markers : undefined}
        />
      ),
    },
    {
      page: "total-blocks",
      cards: [
        markNetworkWide(
          {
            name: "Total Blocks",
            description: "The number of blocks that contain blob transactions.",
            metric: { primary: { value: metrics?.totalBlocks } },
          },
          isFiltered
        ),
      ],
      chart: (
        <TotalBlocksChart
          {...buildChartProps(variant, global, "total-blocks")}
        />
      ),
    },
    {
      page: "total-blob-gas-used-comparison",
      cards: [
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
      ],
      chart: (
        <TotalBlobGasComparisonChart
          {...buildChartProps(
            variant,
            global,
            "total-blob-gas-used-comparison"
          )}
        />
      ),
    },
  ];
}

export const BlobSpaceTab: FC<StatsSectionProps> = function (props) {
  const utilization = useUtilizationQuery(props);

  return (
    <StatsViewsLayout
      variant={props.variant}
      views={getBlobSpaceViews(props, utilization)}
      page={props.page}
    />
  );
};
