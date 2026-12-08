import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
  LINE_ACCENT_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";

// The areas of the lines would cover each other.
const LINE_STYLE = { type: "line", showArea: false } as const;

export const ActiveAddressesChart = createTimeseriesChart({
  baseProps: {
    title: "Active Addresses",
    description:
      "The addresses with at least one blob transaction in each period. An active receiver received a transaction that is not a self-send. An address that sends and receives counts one time in the active addresses.",
    yAxis: { type: "count" },
    legendPosition: "bottom",
    // Keep this order. The legend and the tooltip show the series in reverse
    // order.
    sortSeries: false,
    timeseries: [
      {
        ...LINE_STYLE,
        name: "Active Receivers",
        metric: "totalActiveReceivers",
        color: GLOBAL_SECONDARY_SERIES_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...LINE_STYLE,
        name: "Active Senders",
        metric: "totalActiveSenders",
        color: LINE_ACCENT_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...LINE_STYLE,
        name: "Active Addresses",
        metric: "totalActiveAddresses",
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
        z: 3,
      },
    ],
    skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 3 } },
  },
  requiredMetrics: [
    "totalActiveReceivers",
    "totalActiveSenders",
    "totalActiveAddresses",
  ],
  componentName: "ActiveAddressesChart",
});
