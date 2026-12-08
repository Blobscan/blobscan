import type { FC } from "react";

import { TotalBlocksChart } from "~/components/TimeseriesCharts/TotalBlocksChart";
import { markNetworkWide } from "./helpers/cards";
import { buildChartProps } from "./helpers/charts";
import { StatsViewsLayout } from "./helpers/views";
import type { StatsSectionProps } from "./types";

/**
 * The blocks that contain blob transactions. The number is the same for all
 * the network, so a filter does not change it.
 */
export const BlocksTab: FC<StatsSectionProps> = function (props) {
  const { variant, metrics, global, isFiltered } = props;

  return (
    <StatsViewsLayout
      section={props}
      views={[
        {
          page: "total-blocks",
          cards: [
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
          chart: (
            <TotalBlocksChart
              {...buildChartProps(variant, global, "total-blocks")}
            />
          ),
        },
      ]}
    />
  );
};
