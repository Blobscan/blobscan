import type { FC } from "react";

import { BlobGasPriceChart } from "~/components/TimeseriesCharts/BlobGasPriceChart";
import { TotalBlobGasUsedChart } from "~/components/TimeseriesCharts/TotalBlobGasUsedChart";
import { buildAvgPriceCard, markNetworkWide } from "./helpers/cards";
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
          buildAvgPriceCard({
            section: { variant, metrics, global },
            name: "Avg. Blob Gas Price",
            subject: "price per unit of blob gas",
            prices: {
              avg: metrics?.avgBlobGasPrice,
              min: metrics?.minBlobGasPrice,
              minAt: metrics?.minBlobGasPriceAt,
              max: metrics?.maxBlobGasPrice,
              maxAt: metrics?.maxBlobGasPriceAt,
            },
            averages,
            type: "ethereum",
            numberFormatOpts: GAS_PRICE_FORMAT,
            ariaLabel: "Blob gas price range",
          }),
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
