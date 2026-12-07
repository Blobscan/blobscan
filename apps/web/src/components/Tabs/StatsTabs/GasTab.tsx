import type { FC } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { BlobGasPriceChart } from "~/components/TimeseriesCharts/BlobGasPriceChart";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import {
  formatExtremeDate,
  markNetworkWide,
  PriceRangeBar,
} from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

const GAS_PRICE_FORMAT = { maximumFractionDigits: 9 };

function getGasCards({
  metrics,
  isFiltered,
}: StatsSectionProps): MetricsSectionCard[] {
  return [
    {
      name: "Total Blob Gas Used",
      description:
        "The total blob gas used. Blob gas is separate from execution gas.",
      metric: { primary: { value: metrics?.totalBlobGasUsed } },
    },
    markNetworkWide(
      {
        name: "Max. Blob Gas Price",
        description:
          "The highest price per unit of blob gas in the selected scope.",
        metric: {
          primary: {
            value: metrics?.maxBlobGasPrice,
            type: "ethereum",
            numberFormatOpts: GAS_PRICE_FORMAT,
          },
        },
        secondaryValue: formatExtremeDate(metrics?.maxBlobGasPriceAt),
      },
      isFiltered
    ),
    markNetworkWide(
      {
        name: "Avg. Blob Gas Price",
        description: "The average price per unit of blob gas.",
        metric: {
          primary: {
            value: metrics?.avgBlobGasPrice,
            type: "ethereum",
            numberFormatOpts: GAS_PRICE_FORMAT,
          },
        },
        footer: (
          <PriceRangeBar
            isLoading={!metrics}
            min={metrics?.minBlobGasPrice}
            minAt={metrics?.minBlobGasPriceAt}
            max={metrics?.maxBlobGasPrice}
            maxAt={metrics?.maxBlobGasPriceAt}
            avg={metrics?.avgBlobGasPrice}
            type="ethereum"
            ariaLabel="Blob gas price range"
          />
        ),
      },
      isFiltered
    ),
  ];
}

/**
 * The blob gas that blobs used, by rollup and category, and the price of
 * blob gas. The price is the same for all the network, so a filter does not
 * change it.
 */
export const GasTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized, global, isFiltered } = props;

  return (
    <MetricsSectionLayout
      cards={getGasCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <TotalBlobGasUsedChart
        {...buildChartProps(variant, categorized, "gas")}
      />
      <BlobGasPriceChart
        {...buildChartProps(variant, global, "gas", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
