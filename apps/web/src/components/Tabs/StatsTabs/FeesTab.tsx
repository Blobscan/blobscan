import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { AvgBlobBaseFeeChart } from "~/components/TimeseriesCharts/AvgBlobBaseFeeChart";
import { AvgBlobBaseFeeUsdChart } from "~/components/TimeseriesCharts/AvgBlobBaseFeeUsdChart";
import { BlobGasPriceChart } from "~/components/TimeseriesCharts/BlobGasPriceChart";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import { TotalBlobBaseFeesChart } from "~/components/TimeseriesCharts/TotalBlobBaseFeesChart";
import { TotalBlobBaseFeesUsdChart } from "~/components/TimeseriesCharts/TotalBlobBaseFeesUsdChart";
import { buildChartControls, CHART_PROPS, networkWideCard } from "./helpers";
import type { StatsSectionProps } from "./types";

const GAS_PRICE_FORMAT = { maximumFractionDigits: 9 };

function difference<T extends bigint | number>(a?: T, b?: T) {
  return a !== undefined && b !== undefined ? ((a - b) as T) : undefined;
}

export function getFeesCards({
  metrics,
  isMainnet,
  isFiltered,
}: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Total Blob Fees",
      description:
        "The total blob base fees. These fees exclude execution gas fees.",
      metric: {
        // Use native fees when the network has no ETH price.
        primary:
          isMainnet === true
            ? { value: metrics?.totalBlobBaseFeeUsd, type: "fiat" }
            : {
                value:
                  isMainnet === false ? metrics?.totalBlobBaseFee : undefined,
                type: "ethereum",
              },
      },
    },
    {
      name: "Total Tx Fees Saved",
      description:
        "The estimated cost to send blob data as calldata, minus the blob base fees.",
      metric: {
        primary:
          isMainnet === true
            ? {
                value: difference(
                  metrics?.totalBlobAsCalldataFeeUsd,
                  metrics?.totalBlobBaseFeeUsd
                ),
                type: "fiat",
              }
            : {
                value:
                  isMainnet === false
                    ? difference(
                        metrics?.totalBlobAsCalldataFee,
                        metrics?.totalBlobBaseFee
                      )
                    : undefined,
                type: "ethereum",
              },
      },
    },
    networkWideCard(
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
      },
      isFiltered
    ),
    networkWideCard(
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
    networkWideCard(
      {
        name: "Min. Blob Gas Price",
        description:
          "The lowest price per unit of blob gas in the selected scope.",
        metric: {
          primary: {
            value: metrics?.minBlobGasPrice,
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
  const {
    categorizedDatasets,
    isCategorizedLoading,
    globalDatasets,
    isGlobalLoading,
    isMainnet,
    isFiltered,
  } = props;

  return (
    <MetricsSectionLayout cards={getFeesCards(props)}>
      <FeeUnitChart
        {...CHART_PROPS}
        ethChart={TotalBlobBaseFeesChart}
        usdChart={isMainnet ? TotalBlobBaseFeesUsdChart : undefined}
        defaultUnit="usd"
        dataset={categorizedDatasets}
        isLoading={isCategorizedLoading}
        headerControls={(unit) =>
          buildChartControls("total-blob-base-fees", { unit })
        }
      />
      <FeeUnitChart
        {...CHART_PROPS}
        ethChart={AvgBlobBaseFeeChart}
        usdChart={isMainnet ? AvgBlobBaseFeeUsdChart : undefined}
        defaultUnit="usd"
        dataset={globalDatasets}
        isLoading={isGlobalLoading}
        headerControls={(unit) =>
          buildChartControls("avg-blob-base-fee", {
            unit,
            isNetworkWide: isFiltered,
          })
        }
      />
      <BlobGasPriceChart
        {...CHART_PROPS}
        dataset={globalDatasets}
        isLoading={isGlobalLoading}
        headerControls={buildChartControls("blob-gas-price", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
