import type { FC } from "react";

import type { MetricCardProps } from "~/components/Cards/MetricCard";
import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalTransactionsChart } from "~/components/TimeseriesCharts/TotalTransactionsChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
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
  const { variant, categorized, global, isFiltered } = props;

  return (
    <MetricsSectionLayout
      cards={getTransactionsCards(props)}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <TotalTransactionsChart
        {...buildChartProps(variant, categorized, "transactions")}
      />
      <TotalUniqueAddressesChart
        {...buildChartProps(variant, global, "transactions", {
          isNetworkWide: isFiltered,
        })}
      />
    </MetricsSectionLayout>
  );
};
