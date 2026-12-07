import type { FC } from "react";

import { BlobGasPriceChart } from "~/components/TimeseriesCharts/BlobGasPriceChart";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import {
  formatExtremeDate,
  markNetworkWide,
  PriceRangeBar,
} from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { useGlobalPeriodExtremes } from "./helpers/periods";
import type { PeriodValueExtremes } from "./helpers/periods";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps } from "./types";

const GAS_PRICE_FORMAT = { maximumFractionDigits: 9 };

function getGasViews(
  { variant, metrics, categorized, global, isFiltered }: StatsSectionProps,
  averages: PeriodValueExtremes | undefined
): StatsChartView[] {
  return [
    {
      page: "total-blob-gas-used",
      cards: [
        {
          name: "Total Blob Gas Used",
          description:
            "The total blob gas used. Blob gas is separate from execution gas.",
          metric: { primary: { value: metrics?.totalBlobGasUsed } },
        },
      ],
      chart: (
        <TotalBlobGasUsedChart
          {...buildChartProps(variant, categorized, "total-blob-gas-used")}
        />
      ),
    },
    {
      page: "blob-gas-price",
      cards: [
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
            description:
              variant === "detail"
                ? "The average price per unit of blob gas in the time frame. The bar shows the lowest and the highest prices, and their dates. The markers show the lowest and the highest averages of one period of the time frame."
                : "The average price per unit of blob gas for all time. The bar shows the lowest and the highest prices, and their dates.",
            metric: {
              primary: {
                value: metrics?.avgBlobGasPrice,
                type: "ethereum",
                numberFormatOpts: GAS_PRICE_FORMAT,
              },
            },
            footer: (
              <PriceRangeBar
                // On a detail page, the markers come from the periods of the
                // chart.
                isLoading={
                  !metrics || (variant === "detail" && global.isLoading)
                }
                averages={averages}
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
      ],
      chart: (
        <BlobGasPriceChart
          {...buildChartProps(variant, global, "blob-gas-price", {
            isNetworkWide: isFiltered,
          })}
        />
      ),
    },
  ];
}

/**
 * The blob gas that blobs used, by rollup and category, and the price of
 * blob gas. The price is the same for all the network, so a filter does not
 * change it.
 */
export const GasTab: FC<StatsSectionProps> = function (props) {
  const averages = useGlobalPeriodExtremes(props, "avgBlobGasPrice");

  return (
    <StatsViewsLayout
      variant={props.variant}
      views={getGasViews(props, averages)}
      page={props.page}
    />
  );
};
