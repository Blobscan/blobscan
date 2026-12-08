import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
  LINE_ACCENT_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";

// The areas of the lines would cover each other.
const LINE_STYLE = { type: "line", showArea: false } as const;

/**
 * The running totals of the senders, the receivers and the addresses. The
 * colors of the roles are the same as in the Active Addresses chart.
 */
export const TotalAddressesChart = createTimeseriesChart({
  baseProps: {
    title: "Total Addresses",
    description:
      "All the addresses with at least one blob transaction until the end of each period. A receiver received a transaction that is not a self-send. An address that sends and receives counts one time in the total addresses.",
    yAxis: { type: "count" },
    legendPosition: "bottom",
    // Keep this order. The legend and the tooltip show the series in reverse
    // order.
    sortSeries: false,
    timeseries: [
      {
        ...LINE_STYLE,
        name: "Total Receivers",
        metric: "totalReceivers",
        color: GLOBAL_SECONDARY_SERIES_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...LINE_STYLE,
        name: "Total Senders",
        metric: "totalSenders",
        color: LINE_ACCENT_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...LINE_STYLE,
        name: "Total Addresses",
        metric: "totalAddresses",
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
        z: 3,
      },
    ],
    skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 3 } },
  },
  requiredMetrics: ["totalReceivers", "totalSenders", "totalAddresses"],
  componentName: "TotalAddressesChart",
});
