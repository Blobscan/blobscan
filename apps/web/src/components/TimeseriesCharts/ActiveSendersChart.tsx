import { createTimeseriesChart } from "./factories";

/**
 * The active senders of each rollup and category. A sender has one category,
 * so the series add up to the active senders of the selection.
 */
export const ActiveSendersChart = createTimeseriesChart({
  baseProps: {
    title: "Active Senders by Rollup",
    description:
      "The number of addresses that sent at least one blob transaction in each period, by rollup and category.",
    yAxis: { type: "count" },
    timeseries: [
      {
        type: "bar",
        metric: "totalActiveSenders",
        stack: "total",
      },
    ],
    skeletonOpts: { chart: { variant: "bar" } },
    tooltipOpts: { displayTotal: true },
  },
  requiredMetrics: ["totalActiveSenders"],
  componentName: "ActiveSendersChart",
});
