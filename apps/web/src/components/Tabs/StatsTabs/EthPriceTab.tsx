import type { FC } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { buildAvgPriceCard, markUnavailable } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import { useGlobalPeriodExtremes } from "./helpers/periods";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the ETH price is the same
// for all the network.
export const EthPriceTab: FC<StatsSectionProps> = function (props) {
  const { variant, metrics, global } = props;
  const averages = useGlobalPeriodExtremes(props, "avgEthPrice");

  return (
    <MetricsSectionLayout
      cards={markUnavailable(
        [
          buildAvgPriceCard({
            section: { variant, metrics, global },
            name: "Avg. ETH Price",
            subject: "ETH price in USD",
            prices: {
              avg: metrics?.avgEthPrice,
              min: metrics?.minEthPrice,
              minAt: metrics?.minEthPriceAt,
              max: metrics?.maxEthPrice,
              maxAt: metrics?.maxEthPriceAt,
            },
            averages,
            type: "fiat",
            ariaLabel: "ETH price range",
          }),
        ],
        !metrics
      )}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <EthPriceChart {...buildChartProps(variant, global, "eth-price")} />
    </MetricsSectionLayout>
  );
};
