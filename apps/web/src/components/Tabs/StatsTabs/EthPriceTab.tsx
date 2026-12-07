import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { PriceRangeBar } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the ETH price is the same
// for all the network.
function getEthPriceCards({ metrics }: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Avg. ETH Price",
      description:
        "The average ETH price in USD in the selected scope. The bar shows the lowest and the highest prices, and their dates.",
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
