import type { FC } from "react";

import { EthPriceChart } from "~/components/TimeseriesCharts/EthPriceChart";
import { buildAvgPriceCard } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { useGlobalPeriodExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the ETH price is the same
// for all the network.
export const EthPriceTab: FC<StatsSectionProps> = function (props) {
  const { variant, metrics, global } = props;
  const averages = useGlobalPeriodExtremes(props, "avgEthPrice");

  return (
    <StatsViewsLayout
      section={props}
      views={[
        {
          page: "eth-price",
          cards: [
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
          chart: (
            <EthPriceChart {...buildChartProps(variant, global, "eth-price")} />
          ),
        },
      ]}
    />
  );
};
