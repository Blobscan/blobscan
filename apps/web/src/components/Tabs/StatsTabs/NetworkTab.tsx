import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalBlobGasComparisonChart } from "~/components/TimeseriesCharts/TotalBlobGasComparisonChart";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { buildChartControls, CHART_PROPS, networkWideCard } from "./helpers";
import type { StatsSectionProps } from "./types";

export function getNetworkCards({
  metrics,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  const calldataGasUsed = metrics?.totalBlobAsCalldataGasUsed;
  const blobGasUsed = metrics?.totalBlobGasUsed;

  return [
    networkWideCard(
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
          value:
            calldataGasUsed !== undefined && blobGasUsed !== undefined
              ? calldataGasUsed - blobGasUsed
              : undefined,
        },
      },
    },
  ];
}

export const NetworkTab: FC<StatsSectionProps> = function (props) {
  const {
    categorizedDatasets,
    isCategorizedLoading,
    globalDatasets,
    isGlobalLoading,
    isFiltered,
  } = props;

  return (
    <MetricsSectionLayout cards={getNetworkCards(props)}>
      <TotalBlocksChart
        {...CHART_PROPS}
        dataset={globalDatasets}
        isLoading={isGlobalLoading}
        headerControls={buildChartControls("total-blocks", {
          isNetworkWide: isFiltered,
        })}
      />
      <TotalBlobGasUsedChart
        {...CHART_PROPS}
        dataset={categorizedDatasets}
        isLoading={isCategorizedLoading}
        headerControls={buildChartControls("total-blob-gas-used")}
      />
      <TotalBlobGasComparisonChart
        {...CHART_PROPS}
        dataset={globalDatasets}
        isLoading={isGlobalLoading}
        headerControls={buildChartControls("total-blob-gas-used-comparison", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
