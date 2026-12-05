import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { buildChartControls, CHART_PROPS } from "./helpers";
import type { StatsSectionProps } from "./types";

// The page hides the filters on this section: the ETH price is the same for
// all the network.
export function getEthPriceCards({
  metrics,
}: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Max. ETH Price",
      description: "The highest ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.maxEthPrice, type: "fiat" } },
    },
    {
      name: "Avg. ETH Price",
      description: "The average ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.avgEthPrice, type: "fiat" } },
    },
    {
      name: "Min. ETH Price",
      description: "The lowest ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.minEthPrice, type: "fiat" } },
    },
  ];
}

export const EthPriceTab: FC<StatsSectionProps> = function (props) {
  return (
    <MetricsSectionLayout cards={getEthPriceCards(props)}>
      <EthPriceChart
        {...CHART_PROPS}
        dataset={props.globalDatasets}
        isLoading={props.isGlobalLoading}
        headerControls={buildChartControls("eth-price")}
      />
    </MetricsSectionLayout>
  );
};
