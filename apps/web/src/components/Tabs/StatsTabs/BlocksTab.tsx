import type { FC } from "react";

import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { buildChartProps } from "./helpers/charts";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsChartView } from "./helpers/views";
import type { StatsSectionProps } from "./types";

// The detail page has no filters on this section: the blocks are the same
// for all the network.
function getBlocksViews({
  variant,
  metrics,
  global,
}: StatsSectionProps): StatsChartView[] {
  return [
    {
      page: "total-blocks",
      cards: [
        {
          name: "Total Blocks",
          description: "The number of blocks that contain blob transactions.",
          metric: { primary: { value: metrics?.totalBlocks } },
        },
      ],
      chart: (
        <TotalBlocksChart
          {...buildChartProps(variant, global, "total-blocks")}
        />
      ),
    },
  ];
}

/** The blocks of the network that contain blob transactions. */
export const BlocksTab: FC<StatsSectionProps> = function (props) {
  return (
    <StatsViewsLayout
      variant={props.variant}
      views={getBlocksViews(props)}
      page={props.page}
    />
  );
};
