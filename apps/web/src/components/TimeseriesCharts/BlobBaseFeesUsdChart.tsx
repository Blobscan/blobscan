import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";

/**
 * The USD form of BlobBaseFeesChart. The average divides by the transactions
 * that have a USD fee (see avgBlobBaseFeeUsd).
 */
export const BlobBaseFeesUsdChart = createTimeseriesChart({
  baseProps: {
    description:
      "The total blob base fees in each period, in USD (bars), and the average blob base fee per transaction (line, right axis). These fees exclude execution gas fees.",
    title: "Blob Base Fees",
    yAxis: {
      type: "count",
      unitType: "fiat",
      unit: "USD",
    },
    y2Axis: {
      type: "average",
      unitType: "fiat",
      unit: "USD",
    },
    timeseries: [
      {
        type: "bar",
        metric: "totalBlobBaseFeeUsd",
        stack: "total",
      },
      {
        name: "Avg. Blob Base Fee",
        type: "line",
        metric: "avgBlobBaseFeeUsd",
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
  requiredMetrics: ["totalBlobBaseFeeUsd", "totalUsdPricedTransactions"],
  componentName: "BlobBaseFeesUsdChart",
});
