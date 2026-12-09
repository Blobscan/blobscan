import { NETWORK_ADDRESS_ROLE_CONFIG } from "./address-roles";
import type { NetworkAddressRole } from "./address-roles";
import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
  LINE_ACCENT_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";

const { addresses, senders, receivers } = NETWORK_ADDRESS_ROLE_CONFIG;

/** The line of the active addresses of a role. */
function activeLine(role: NetworkAddressRole) {
  const { label, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return {
    type: "line",
    // The areas of the lines would cover each other.
    showArea: false,
    name: `Active ${label}`,
    metric: metrics.active,
  } as const;
}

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
        ...activeLine("receivers"),
        color: GLOBAL_SECONDARY_SERIES_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...activeLine("senders"),
        color: LINE_ACCENT_COLOR,
        lineStyle: { width: 2 },
      },
      {
        ...activeLine("addresses"),
        color: GLOBAL_MAIN_SERIES_COLOR,
        lineStyle: { width: 3 },
        z: 3,
      },
    ],
    skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 3 } },
  },
  requiredMetrics: [
    receivers.metrics.active,
    senders.metrics.active,
    addresses.metrics.active,
  ],
  componentName: "ActiveAddressesChart",
});
