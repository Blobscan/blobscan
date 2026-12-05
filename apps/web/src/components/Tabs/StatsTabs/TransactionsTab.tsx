import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalTransactionsChart } from "~/components/TimeseriesCharts/TotalTransactionsChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import { buildChartControls, CHART_PROPS } from "./helpers";
import type { StatsSectionProps } from "./types";

export function getTransactionsCards({
  metrics,
}: StatsSectionProps): MetricCardProps[] {
  return [
    {
      name: "Total Transactions",
      description: "The number of transactions that contain blobs.",
      metric: { primary: { value: metrics?.totalTransactions } },
    },
    {
      name: "Total Unique Receivers",
      description:
        "The number of addresses whose first received blob transaction is in the selected period.",
      metric: { primary: { value: metrics?.totalUniqueReceivers } },
    },
    {
      name: "Total Unique Senders",
      description:
        "The number of addresses whose first sent blob transaction is in the selected period.",
      metric: { primary: { value: metrics?.totalUniqueSenders } },
    },
  ];
}

export const TransactionsTab: FC<StatsSectionProps> = function (props) {
  return (
    <MetricsSectionLayout cards={getTransactionsCards(props)}>
      <TotalTransactionsChart
        {...CHART_PROPS}
        dataset={props.categorizedDatasets}
        isLoading={props.isCategorizedLoading}
        headerControls={buildChartControls("total-transactions")}
      />
      <TotalUniqueAddressesChart
        {...CHART_PROPS}
        dataset={props.globalDatasets}
        isLoading={props.isGlobalLoading}
        headerControls={buildChartControls("total-unique-addresses", {
          isNetworkWide: props.isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
