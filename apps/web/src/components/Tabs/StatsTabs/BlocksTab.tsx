import type { FC } from "react";

import { MetricsSectionLayout } from "~/components/Layouts/MetricsSectionLayout";
import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { markNetworkWide, markUnavailable } from "./helpers/cards";
import { buildChartProps, CHART_COLUMNS } from "./helpers/charts";
import type { StatsSectionProps } from "./types";

/**
 * The blocks that contain blob transactions. The number is the same for all
 * the network, so a filter does not change it.
 */
export const BlocksTab: FC<StatsSectionProps> = function (props) {
  const { variant, metrics, global, isFiltered } = props;

  return (
    <MetricsSectionLayout
      cards={markUnavailable(
        [
          markNetworkWide(
            {
              name: "Total Blocks",
              description:
                "The number of blocks that contain blob transactions.",
              metric: { primary: { value: metrics?.totalBlocks } },
            },
            isFiltered
          ),
        ],
        !metrics
      )}
      chartColumns={CHART_COLUMNS[variant]}
    >
      <TotalBlocksChart {...buildChartProps(variant, global, "total-blocks")} />
    </MetricsSectionLayout>
  );
};
