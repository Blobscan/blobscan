import type { FC } from "react";

import { TotalTransactionsChart } from "~/components/TimeseriesCharts/TotalTransactionsChart";
import { buildChartProps } from "./helpers/charts";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps } from "./types";

function getTransactionsViews({
  variant,
  metrics,
  categorized,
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
