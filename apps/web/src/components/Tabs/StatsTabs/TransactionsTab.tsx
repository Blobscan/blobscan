import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalTransactionsChart } from "~/components/TimeseriesCharts/TotalTransactionsChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import { buildChartProps } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

function getTransactionsCards({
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
        {...buildChartProps(props.categorized, "total-transactions")}
      />
      <TotalUniqueAddressesChart
        {...buildChartProps(props.global, "total-unique-addresses", {
          isNetworkWide: props.isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
