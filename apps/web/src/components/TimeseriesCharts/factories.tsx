/**
 * Functions that make timeseries chart components. Put other chart helpers in
 * helpers.ts.
 */
import type { FC, ReactNode } from "react";
import React from "react";

import type { EtherUnit } from "@blobscan/eth-format";

import type { TimeseriesMetric } from "~/types";
import type { Axis } from "../Charts/ChartBase";
import { TimeseriesChartBase } from "../Charts/TimeseriesChartBase";
import type {
  TimeseriesChartBaseProps,
  TimeseriesChartProps,
} from "../Charts/TimeseriesChartBase";
import {
  GLOBAL_MAIN_SERIES_COLOR,
  GLOBAL_SECONDARY_SERIES_COLOR,
} from "./colors";
import { getMetricColumns } from "./helpers";
import type { ChartMetric, DerivedMetric, FormulaMetric } from "./helpers";

export type TimeseriesChartComponent = FC<TimeseriesChartProps> & {
  displayName?: string;
  requiredMetrics: [TimeseriesMetric, ...TimeseriesMetric[]];
  /** The Ether unit of the values of a chart with amounts in Ether. */
  yDisplayUnit?: EtherUnit;
};

export function createTimeseriesChart({
  baseProps: { skeletonOpts: baseSkeletonOpts = {}, ...restBaseProps },
  requiredMetrics,
  componentName,
}: {
  baseProps: TimeseriesChartBaseProps;
  requiredMetrics: [TimeseriesMetric, ...TimeseriesMetric[]];
  componentName: string;
}): TimeseriesChartComponent {
  const Chart = function ({
    skeletonOpts = {},
    ...restProps
  }: TimeseriesChartProps) {
    return (
      <TimeseriesChartBase
        skeletonOpts={{
          ...baseSkeletonOpts,
          ...skeletonOpts,
          chart: {
            ...(baseSkeletonOpts?.chart ?? {}),
            ...(skeletonOpts?.chart ?? {}),
          },
          legend: {
            ...(baseSkeletonOpts?.legend ?? {}),
            ...(skeletonOpts?.legend ?? {}),
          },
        }}
        {...restBaseProps}
        {...restProps}
      />
    );
  };

  Chart.displayName = componentName;

  return Object.assign(React.memo(Chart), {
    requiredMetrics,
    yDisplayUnit:
      restBaseProps.yAxis.unitType === "ether"
        ? restBaseProps.yAxis.displayUnit ?? restBaseProps.yAxis.unit
        : undefined,
  });
}

// The average is the main line. The maximum and the minimum have a very
// different intensity and no area. They are drawn above the area of the
// average, because the area fills the chart up to the average line and covers
// the minimum.
const MAX_MIN_SERIES_STYLE = {
  type: "line",
  color: GLOBAL_SECONDARY_SERIES_COLOR,
  showArea: false,
  lineStyle: { width: 2 },
  z: 3,
} as const;

/**
 * Makes a chart that shows the maximum, the average and the minimum of a
 * value.
 */
export function createMaxAvgMinChart({
  title,
  description,
  label,
  metrics: { max, avg, min },
  yAxis,
  componentName,
}: {
  title: string;
  description?: ReactNode;
  /** The series names are "Max. <label>", "Avg. <label>" and "Min. <label>". */
  label: string;
  metrics: {
    max: TimeseriesMetric;
    avg: TimeseriesMetric;
    min: TimeseriesMetric;
  };
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title,
      description,
      yAxis,
      timeseries: [
        {
          ...MAX_MIN_SERIES_STYLE,
          name: `Max. ${label}`,
          metric: max,
        },
        {
          name: `Avg. ${label}`,
          type: "line",
          metric: avg,
          color: GLOBAL_MAIN_SERIES_COLOR,
          lineStyle: { width: 3 },
        },
        {
          ...MAX_MIN_SERIES_STYLE,
          name: `Min. ${label}`,
          metric: min,
        },
      ],
      skeletonOpts: {
        chart: {
          variant: "line",
        },
        legend: {
          itemCount: 3,
        },
      },
    },
    requiredMetrics: [max, avg, min],
    componentName,
  });
}

/**
 * Makes a chart that shows a total in stacked bars, one for each dataset, and
 * the average of all the datasets in a line on the right y-axis. The average
 * is a computed metric of the combined dataset, so it follows the category
 * and rollup filters.
 */
export function createTotalWithAvgChart({
  title,
  description,
  avgLabel,
  totalLabel,
  metrics: { total, avg },
  yAxis,
  componentName,
}: {
  title: string;
  description?: ReactNode;
  avgLabel: string;
  totalLabel: string;
  metrics: { total: ChartMetric; avg: DerivedMetric | FormulaMetric };
  /** The axis of the total. The axis of the average has the same unit. */
  yAxis: Axis;
  componentName: string;
}): TimeseriesChartComponent {
  return createTimeseriesChart({
    baseProps: {
      title,
      description,
      yAxis,
      y2Axis: { ...yAxis, type: "average" },
      timeseries: [
        { type: "bar", metric: total, stack: "total" },
        {
          name: avgLabel,
          type: "line",
          metric: avg,
          color: GLOBAL_MAIN_SERIES_COLOR,
          showArea: false,
          yAxisIndex: 1,
          combined: true,
          z: 3,
        },
      ],
      skeletonOpts: { chart: { variant: "bar" } },
      tooltipOpts: { displayTotal: true, totalLabel },
    },
    requiredMetrics: [
      ...new Set([...getMetricColumns(total), ...getMetricColumns(avg)]),
    ] as [TimeseriesMetric, ...TimeseriesMetric[]],
    componentName,
  });
}
