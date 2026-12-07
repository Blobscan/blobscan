import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { BlobBaseFeesChart } from "~/components/TimeseriesCharts/BlobBaseFeesChart";
import { BlobBaseFeesUsdChart } from "~/components/TimeseriesCharts/BlobBaseFeesUsdChart";
import { BlobGasPriceChart } from "~/components/TimeseriesCharts/BlobGasPriceChart";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import {
  buildFeeMetric,
  difference,
  formatExtremeDate,
  markNetworkWide,
} from "./helpers/cards";
import {
  buildChartControls,
  buildChartDataProps,
  buildChartProps,
  CHART_COLUMNS,
} from "./helpers/charts";
import type { StatsSectionProps } from "./types";

const GAS_PRICE_FORMAT = { maximumFractionDigits: 9 };

function getFeesCards({
  metrics,
  hasEthPrice,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Total Blob Fees",
      description:
        "The total blob base fees. These fees exclude execution gas fees.",
      metric: {
        primary: buildFeeMetric(hasEthPrice, {
          usd: metrics?.totalBlobBaseFeeUsd,
          eth: metrics?.totalBlobBaseFee,
        }),
      },
    },
    {
      name: "Total Tx Fees Saved",
      description:
        "The estimated cost to send blob data as calldata, minus the blob base fees.",
      metric: {
        primary: buildFeeMetric(hasEthPrice, {
          usd: difference(
            metrics?.totalBlobAsCalldataFeeUsd,
            metrics?.totalBlobBaseFeeUsd
          ),
          eth: difference(
            metrics?.totalBlobAsCalldataFee,
            metrics?.totalBlobBaseFee
          ),
        }),
      },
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
      },
      isFiltered
    ),
    {
      name: "Avg. Max Blob Gas Fee",
      description:
        "The average maximum fee per unit of blob gas set by transaction senders.",
      metric: {
        primary: { value: metrics?.avgMaxBlobGasFee, type: "ethereum" },
      },
    },
  ];
}

export const FeesTab: FC<StatsSectionProps> = function (props) {
  const { variant, categorized, global, hasEthPrice, isFiltered } = props;

  return (
    <MetricsSectionLayout
      cards={getFeesCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <FeeUnitChart
        {...buildChartDataProps(variant, categorized)}
        ethChart={BlobBaseFeesChart}
        usdChart={hasEthPrice ? BlobBaseFeesUsdChart : undefined}
        defaultUnit="usd"
        headerControls={() => buildChartControls(variant, "fees")}
      />
      <BlobGasPriceChart
        {...buildChartProps(variant, global, "fees", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
