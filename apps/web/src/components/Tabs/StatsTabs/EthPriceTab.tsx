import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { formatExtremeDate, PriceRangeBar } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the ETH price is the same
// for all the network.
function getEthPriceCards({ metrics }: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Max. ETH Price",
      description: "The highest ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.maxEthPrice, type: "fiat" } },
      secondaryValue: formatExtremeDate(metrics?.maxEthPriceAt),
    },
    {
      name: "Avg. ETH Price",
      description: "The average ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.avgEthPrice, type: "fiat" } },
      footer: (
        <PriceRangeBar
          isLoading={!metrics}
          min={metrics?.minEthPrice}
          minAt={metrics?.minEthPriceAt}
          max={metrics?.maxEthPrice}
          maxAt={metrics?.maxEthPriceAt}
          avg={metrics?.avgEthPrice}
          type="fiat"
          ariaLabel="ETH price range"
        />
      ),
    },
    {
      name: "Min. ETH Price",
      description: "The lowest ETH price in USD in the selected scope.",
      metric: { primary: { value: metrics?.minEthPrice, type: "fiat" } },
    },
  ];
}

export const EthPriceTab: FC<StatsSectionProps> = function (props) {
  const { variant, global } = props;

  return (
    <MetricsSectionLayout
      cards={getEthPriceCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <EthPriceChart {...buildChartProps(variant, global, "eth-price")} />
    </MetricsSectionLayout>
  );
};
