import type { FC } from "react";

import { TotalTransactionsChart } from "~/components/TimeseriesCharts/TotalTransactionsChart";
import { TotalUniqueAddressesChart } from "~/components/TimeseriesCharts/TotalUniqueAddressesChart";
import { buildChartProps } from "./helpers/charts";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps } from "./types";

function getTransactionsViews({
  variant,
  metrics,
  categorized,
  global,
  isFiltered,
}: StatsSectionProps): StatsChartView[] {
  return [
    {
      page: "total-transactions",
      cards: [
        {
          name: "Total Transactions",
          description: "The number of transactions that contain blobs.",
          metric: { primary: { value: metrics?.totalTransactions } },
        },
      ],
      chart: (
        <TotalTransactionsChart
          {...buildChartProps(variant, categorized, "total-transactions")}
        />
      ),
    },
    {
      page: "total-unique-addresses",
      cards: [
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
      ],
      chart: (
        <TotalUniqueAddressesChart
          {...buildChartProps(variant, global, "total-unique-addresses", {
            isNetworkWide: isFiltered,
          })}
        />
      ),
    },
  ];
}

export const TransactionsTab: FC<StatsSectionProps> = function (props) {
  return (
    <StatsViewsLayout
      variant={props.variant}
      views={getTransactionsViews(props)}
      page={props.page}
    />
  );
};
