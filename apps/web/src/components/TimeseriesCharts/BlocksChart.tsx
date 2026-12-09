import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";

const BLOCKS_STACK = "total";

export const BlocksChart = createTimeseriesChart({
  baseProps: {
    description:
      "The blocks of each period: the blocks that contain blob transactions and the blocks with no blobs. A missed slot has no block.",
    title: "Blocks",
    yAxis: { type: "count" },
    legendPosition: "bottom",
    // Keep the order of the stack: the blocks with no blobs are on the
    // blocks with blobs.
    sortSeries: false,
    timeseries: [
      {
        name: "With Blobs",
        type: "bar",
        metric: "totalBlocks",
        color: GLOBAL_MAIN_SERIES_COLOR,
        stack: BLOCKS_STACK,
      },
      {
        name: "Without Blobs",
        type: "bar",
        metric: "blocksWithoutBlobs",
        color: GLOBAL_SECONDARY_SERIES_COLOR,
        stack: BLOCKS_STACK,
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
      legend: {
        itemCount: 2,
      },
    },
    // The total is the number of all the blocks, not the sum of the bars. A
    // period with no number of all the blocks then shows no total.
    tooltipOpts: {
      displayTotal: true,
      totalColumn: "totalChainBlocks",
      totalLabel: "Total Blocks",
    },
  },
  requiredMetrics: ["totalBlocks", "totalChainBlocks"],
  componentName: "BlocksChart",
});
