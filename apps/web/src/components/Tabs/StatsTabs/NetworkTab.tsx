import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalBlobGasComparisonChart } from "~/components/TimeseriesCharts/TotalBlobGasComparisonChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { difference, markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

function getNetworkCards({
  metrics,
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
      name: "Total Blob Gas Used",
      description:
        "The total blob gas used. Blob gas is separate from execution gas.",
      metric: { primary: { value: blobGasUsed } },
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
    </MetricsSectionLayout>
  );
};
