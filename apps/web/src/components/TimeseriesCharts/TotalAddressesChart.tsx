import {
  forEachNetworkAddressRole,
  NETWORK_ADDRESS_ROLE_CONFIG,
  NETWORK_ADDRESS_ROLES,
} from "./address-roles";
import type {
  NetworkAddressRole,
  NetworkAddressRoleChartProps,
} from "./address-roles";
import { GLOBAL_MAIN_SERIES_COLOR } from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";

const DESCRIPTIONS: Record<NetworkAddressRole, string> = {
  addresses:
    "All the addresses with at least one blob transaction until the end of each period. An address that sends and receives counts one time.",
  senders:
    "All the addresses that sent at least one blob transaction until the end of each period.",
  receivers:
    "All the addresses that received at least one blob transaction until the end of each period. A self-send does not make an address a receiver.",
};

function createTotalAddressesChart(
  role: NetworkAddressRole
): TimeseriesChartComponent {
  const { label, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];

  return createTimeseriesChart({
    baseProps: {
      // The title is the same for all the roles. The role selector in the
      // header and the series name show the role.
      title: "Total Addresses",
      description: DESCRIPTIONS[role],
      yAxis: { type: "count" },
      legendPosition: "bottom",
      timeseries: [
        {
          name: `Total ${label}`,
          type: "line",
          metric: metrics.total,
          color: GLOBAL_MAIN_SERIES_COLOR,
        },
      ],
      skeletonOpts: { chart: { variant: "line" }, legend: { itemCount: 1 } },
    },
    requiredMetrics: [metrics.total],
    componentName: `Total${label}Chart`,
  });
}

const CHARTS = forEachNetworkAddressRole(createTotalAddressesChart);

export type TotalAddressesChartProps = NetworkAddressRoleChartProps;

/** The running total of the addresses of a role: one line. */
function TotalAddressesChartBase({
  role,
  ...chartProps
}: TotalAddressesChartProps) {
  const Chart = CHARTS[role];

  return <Chart {...chartProps} />;
}

export const TotalAddressesChart = Object.assign(TotalAddressesChartBase, {
  /** The metrics that the global query must have for the chart of all roles. */
  requiredMetrics: NETWORK_ADDRESS_ROLES.flatMap(
    (role) => CHARTS[role].requiredMetrics
  ),
});
