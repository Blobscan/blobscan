import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";

/**
 * The total blob base fees in bars, and the average blob base fee per
 * transaction in a line on the right y-axis. The average is for all the
 * datasets of the chart, so it follows the category and rollup filters.
 */
export const BlobBaseFeesChart = createTimeseriesChart({
  baseProps: {
    description:
      "The total blob base fees in each period (bars), and the average blob base fee per transaction (line, right axis). These fees exclude execution gas fees.",
    title: "Blob Base Fees",
    yAxis: {
      type: "count",
      unitType: "ether",
      unit: "wei",
      displayUnit: "Gwei",
    },
    y2Axis: {
      type: "average",
      unitType: "ether",
      unit: "wei",
      displayUnit: "Gwei",
    },
    timeseries: [
      {
        type: "bar",
        metric: "totalBlobBaseFee",
        stack: "total",
      },
      {
        name: "Avg. Blob Base Fee",
        type: "line",
        metric: "blobBaseFeePerTx",
        color: GLOBAL_MAIN_SERIES_COLOR,
        showArea: false,
        yAxisIndex: 1,
        combined: true,
        z: 3,
      },
    ],
    skeletonOpts: {
      chart: {
        variant: "bar",
      },
    },
    tooltipOpts: {
      displayTotal: true,
      totalLabel: "Total Blob Base Fees",
    },
  },
  requiredMetrics: ["totalBlobBaseFee", "totalTransactions"],
  componentName: "BlobBaseFeesChart",
});
