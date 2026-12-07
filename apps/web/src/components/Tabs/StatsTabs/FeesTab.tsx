import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { BlobBaseFeesChart } from "~/components/TimeseriesCharts/BlobBaseFeesChart";
import { BlobBaseFeesUsdChart } from "~/components/TimeseriesCharts/BlobBaseFeesUsdChart";
import { FeeUnitChart } from "~/components/TimeseriesCharts/FeeUnitChart";
import { buildFeeValues, difference } from "./helpers/cards";
import {
  buildChartControls,
  buildChartDataProps,
  CHART_COLUMNS,
} from "./helpers/charts";
import type { StatsSectionProps } from "./types";

function getFeesCards({
  metrics,
  hasEthPrice,
}: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Total Blob Fees",
      description:
        "The total blob base fees. These fees exclude execution gas fees.",
      ...buildFeeValues(
        hasEthPrice,
        {
          usd: metrics?.totalBlobBaseFeeUsd,
          eth: metrics?.totalBlobBaseFee,
        },
        !metrics
      ),
    },
    {
      name: "Total Tx Fees Saved",
      description:
        "The estimated cost to send blob data as calldata, minus the blob base fees.",
      ...buildFeeValues(
        hasEthPrice,
        {
          usd: difference(
            metrics?.totalBlobAsCalldataFeeUsd,
            metrics?.totalBlobBaseFeeUsd
          ),
          eth: difference(
            metrics?.totalBlobAsCalldataFee,
            metrics?.totalBlobBaseFee
          ),
        },
        !metrics
      ),
    },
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
  const { variant, categorized, hasEthPrice } = props;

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
    </MetricsSectionLayout>
  );
};
