import type { FC } from "react";
import { useMemo } from "react";

import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { PriceRangeBar } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { getPeriodValueExtremes } from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the ETH price is the same
// for all the network.
function getEthPriceCards(
  { variant, metrics, global }: StatsSectionProps,
  averages: PeriodValueExtremes | undefined
): MetricsSectionCard[] {
  return [
    {
      name: "Avg. ETH Price",
      description:
        variant === "detail"
          ? "The average ETH price in USD in the time frame. The bar shows the lowest and the highest prices, and their dates. The markers show the lowest and the highest averages of one period of the time frame."
          : "The average ETH price in USD for all time. The bar shows the lowest and the highest prices, and their dates.",
      metric: { primary: { value: metrics?.avgEthPrice, type: "fiat" } },
      // The only card of the section. The labels of the markers need the
      // width of two cards.
      isWide: true,
      footer: (
        <PriceRangeBar
          // On a detail page, the markers come from the periods of the chart.
          isLoading={!metrics || (variant === "detail" && global.isLoading)}
          min={metrics?.minEthPrice}
          minAt={metrics?.minEthPriceAt}
          max={metrics?.maxEthPrice}
          maxAt={metrics?.maxEthPriceAt}
          avg={metrics?.avgEthPrice}
          averages={averages}
          type="fiat"
          ariaLabel="ETH price range"
        />
      ),
    },
  ];
}

export const EthPriceTab: FC<StatsSectionProps> = function (props) {
  const { variant, global } = props;
  // Only a detail page has the periods of its time frame. The overview card
  // is an all-time value, and its chart shows only the last days.
  const dataset =
    variant === "detail" && !Array.isArray(global.datasets)
      ? global.datasets
      : undefined;
  const averages = useMemo(
    () => getPeriodValueExtremes(dataset, "avgEthPrice"),
    [dataset]
  );

  return (
    <MetricsSectionLayout
      cards={getEthPriceCards(props, averages)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <EthPriceChart {...buildChartProps(variant, global, "eth-price")} />
    </MetricsSectionLayout>
  );
};
