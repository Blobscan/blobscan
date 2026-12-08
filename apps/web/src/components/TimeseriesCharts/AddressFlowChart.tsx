import type { TimeseriesChartProps } from "../Charts/TimeseriesChartBase";
import {
  NETWORK_ADDRESS_ROLE_CONFIG,
  NETWORK_ADDRESS_ROLES,
} from "./address-roles";
import type { NetworkAddressRole } from "./address-roles";
import {
  CHURNED_SERIES_COLOR,
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
  LINE_ACCENT_COLOR,
} from "./colors";
import { createTimeseriesChart } from "./factories";
import type { TimeseriesChartComponent } from "./factories";
import { getMetricColumns, toSingleDataset } from "./helpers";

/**
 * The stack of the bars. ECharts puts the negative values of a stack under
 * the axis, so the churned addresses do not move the other bars.
 */
const FLOW_STACK = "flow";

function createAddressFlowChart(
  role: NetworkAddressRole,
  { hasChurned }: { hasChurned: boolean }
): TimeseriesChartComponent {
  const { label, noun, metrics } = NETWORK_ADDRESS_ROLE_CONFIG[role];
  const requiredMetrics = [
    ...new Set(
      [
        metrics.new,
        metrics.returning,
        ...(hasChurned ? [metrics.churnedFlow, metrics.netGrowth] : []),
      ].flatMap(getMetricColumns)
    ),
  ] as TimeseriesChartComponent["requiredMetrics"];

  return createTimeseriesChart({
    baseProps: {
      // The title is the same for all the roles. The role selector in the
      // header and the series names show the role.
      title: "Address Flow",
      description: hasChurned
        ? `The active ${noun} of each period: the new ones and the returning ones. The bars under the axis show the churned ${noun}: those that were active in the period before and are not active in this one. The line shows the net growth: the new ${noun} minus the churned ones. The current period has no churned value.`
        : `The active ${noun} of each period: the new ones and the returning ones. Hourly periods have no churned values.`,
      yAxis: { type: "count" },
      legendPosition: "bottom",
      // Keep the order of the stack: the returning addresses are on the new
      // ones. The legend and the tooltip show the series in reverse order.
      sortSeries: false,
      timeseries: [
        {
          name: `New ${label}`,
          type: "bar",
          metric: metrics.new,
          color: GLOBAL_MAIN_SERIES_COLOR,
          stack: FLOW_STACK,
        },
        {
          name: `Returning ${label}`,
          type: "bar",
          metric: metrics.returning,
          color: GLOBAL_SECONDARY_SERIES_COLOR,
          stack: FLOW_STACK,
        },
        ...(hasChurned
          ? ([
              {
                name: `Churned ${label}`,
                type: "bar",
                metric: metrics.churnedFlow,
                color: CHURNED_SERIES_COLOR,
                stack: FLOW_STACK,
              },
              {
                name: "Net Growth",
                type: "line",
                metric: metrics.netGrowth,
                color: LINE_ACCENT_COLOR,
                showArea: false,
                showSymbol: false,
                lineStyle: { width: 2 },
                z: 3,
              },
            ] as const)
          : []),
      ],
      skeletonOpts: {
        chart: { variant: "bar" },
        legend: { itemCount: hasChurned ? 4 : 2 },
      },
      tooltipOpts: {
        // The tooltip shows the churned addresses as a positive count.
        valueColumns: { [metrics.churnedFlow]: metrics.churned },
      },
    },
    requiredMetrics,
    componentName: `${label}FlowChart`,
  });
}

const CHARTS = Object.fromEntries(
  NETWORK_ADDRESS_ROLES.map((role) => [
    role,
    {
      withChurned: createAddressFlowChart(role, { hasChurned: true }),
      withoutChurned: createAddressFlowChart(role, { hasChurned: false }),
    },
  ])
) as Record<
  NetworkAddressRole,
  Record<"withChurned" | "withoutChurned", TimeseriesChartComponent>
>;

export type AddressFlowChartProps = TimeseriesChartProps & {
  role: NetworkAddressRole;
};

/**
 * The address flow of a role in each period: the new and the returning
 * addresses in stacked bars, the churned addresses in bars under the axis,
 * and the net growth in a line. An hour has no churned value, so hourly
 * periods show only the new and the returning addresses.
 */
function AddressFlowChartBase({ role, ...chartProps }: AddressFlowChartProps) {
  const granularity = toSingleDataset(chartProps.dataset)?.granularity;
  const Chart =
    CHARTS[role][granularity === "hour" ? "withoutChurned" : "withChurned"];

  return <Chart {...chartProps} />;
}

export const AddressFlowChart = Object.assign(AddressFlowChartBase, {
  /** The metrics that the global query must have for the chart of all roles. */
  requiredMetrics: NETWORK_ADDRESS_ROLES.flatMap(
    (role) => CHARTS[role].withChurned.requiredMetrics
  ),
});
