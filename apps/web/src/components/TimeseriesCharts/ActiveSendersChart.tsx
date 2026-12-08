import { createTimeseriesChart } from "./factories";

/**
 * The active senders of each category: the rollups and the other senders.
 * Most rollups have only one or a few senders, so the chart does not show
 * each rollup. A sender has one category, so the series add up to the active
 * senders of the selection.
 */
export const ActiveSendersChart = createTimeseriesChart({
  baseProps: {
    title: "Active Senders",
    description:
      "The number of addresses that sent at least one blob transaction in each period: the senders of the rollups and the other senders.",
    yAxis: { type: "count" },
    timeseries: [
      {
        type: "bar",
        metric: "totalActiveSenders",
        stack: "total",
      },
    ],
    skeletonOpts: { chart: { variant: "bar" }, legend: { itemCount: 2 } },
    tooltipOpts: { displayTotal: true },
  },
  requiredMetrics: ["totalActiveSenders"],
  componentName: "ActiveSendersChart",
});
