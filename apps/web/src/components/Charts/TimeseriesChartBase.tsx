import type { FC } from "react";
import { useMemo, useState } from "react";
import type {
  BarSeriesOption,
  LineSeriesOption,
  MarkLineComponentOption,
} from "echarts";
import { useTheme } from "next-themes";

import type { EtherUnit } from "@blobscan/eth-format";

import type { Prettify, ThemeMode } from "~/types";
import { Card } from "../Cards/Card";
import { EtherUnitSelect } from "../Selects/EtherUnitSelect";
import { REFERENCE_LINE_COLOR } from "../TimeseriesCharts/colors";
import { placeChartMarkers } from "../TimeseriesCharts/fork-markers";
import type {
  ChartMarker,
  PlacedChartMarker,
} from "../TimeseriesCharts/fork-markers";
import {
  addComputedColumns,
  combineDatasets,
  getMetricColumns,
  isComputedMetric,
} from "../TimeseriesCharts/helpers";
import type {
  ChartMetric,
  TimeseriesDataset,
} from "../TimeseriesCharts/helpers";
import { ChartBase } from "./ChartBase";
import type { Axis, ChartBaseProps } from "./ChartBase";

type Timeseries = Pick<
  BarSeriesOption | LineSeriesOption,
  "name" | "id" | "stack" | "z"
> &
  Pick<LineSeriesOption, "showSymbol"> & {
    type: "bar" | "line";
    /**
     * A metric of the dataset, or a metric that the chart calculates from
     * the dataset (see DERIVED_METRICS and SUM_METRICS).
     */
    metric: ChartMetric;
    /**
     * The color of the series. Without it, the series gets the color of its
     * dimension (see getDimensionColor).
     */
    color?: ThemeColor;
    /**
     * Fill the area under the series. The default is true. Set it to false
     * when the areas of the series cover each other.
     */
    showArea?: boolean;
    lineStyle?: Pick<
      NonNullable<LineSeriesOption["lineStyle"]>,
      "type" | "width"
    >;
    /** 1 puts the series on the right y-axis (see `y2Axis`). */
    yAxisIndex?: 0 | 1;
    /**
     * Draw one series for the sum of all the datasets, not one series for
     * each dataset. A derived metric divides the sums, so it is the average
     * of all the datasets.
     */
    combined?: boolean;
  };

type ThemeColor = Record<ThemeMode, string>;

export type TimeseriesChartProps = Prettify<
  Pick<
    ChartBaseProps,
    | "headerControls"
    | "hideTitleUnit"
    | "compact"
    | "size"
    | "skeletonOpts"
    | "isLoading"
  > & {
    dataset?: TimeseriesDataset | TimeseriesDataset[];
    /**
     * Points in time that the chart marks with a vertical line, for example
     * fork activations.
     */
    markers?: readonly ChartMarker[];
    /**
     * The Ether unit of the values of a chart with amounts in wei. With it,
     * the parent has the unit selector, and the chart shows none. Without
     * it, the chart shows its own unit selector in the header.
     */
    displayUnit?: EtherUnit;
    /**
     * The blob gas of one blob. A chart with a metric in blobs that comes
     * from a blob gas metric needs it, for example the target of the blobs
     * in a block. Without it, the values of that metric are null.
     */
    gasPerBlob?: bigint;
  }
>;

export type TimeseriesChartBaseProps = Prettify<
  Omit<ChartBaseProps, "axes" | "series" | "dataset"> & {
    dataset?: TimeseriesDataset | TimeseriesDataset[];
    timeseries?: [Timeseries, ...Timeseries[]];
    yAxis: Axis;
    /** A second y-axis on the right, for the series with `yAxisIndex` 1. */
    y2Axis?: Axis;
  } & Pick<TimeseriesChartProps, "markers" | "displayUnit" | "gasPerBlob">
>;

/** True for an axis of amounts in wei: the chart can show them in any Ether unit. */
function isWeiAxis(axis?: Axis) {
  return axis?.unitType === "ether" && axis.unit === "wei";
}

/** Gives the axis with the Ether unit that the user selected. */
function withDisplayUnit<T extends Axis | undefined>(
  axis: T,
  displayUnit: EtherUnit
): T {
  return isWeiAxis(axis) ? ({ ...axis, displayUnit } as T) : axis;
}

function getSeriesStyle(
  { color, showArea = true }: Pick<Timeseries, "color" | "showArea">,
  themeMode: ThemeMode
) {
  const resolvedColor = color?.[themeMode];

  if (!showArea) {
    return {
      ...(resolvedColor ? { itemStyle: { color: resolvedColor } } : {}),
      // Remove the area that ChartBase gives to all the series.
      areaStyle: undefined,
    };
  }

  return resolvedColor
    ? {
        itemStyle: { color: resolvedColor },
        areaStyle: { color: resolvedColor },
      }
    : {};
}

/**
 * Returns a vertical line with a label at the top for each marker. The lines
 * do not react to the pointer, so they do not change the tooltip.
 */
function createMarkerLine(
  markers: PlacedChartMarker[],
  themeMode: ThemeMode
): MarkLineComponentOption {
  const color = REFERENCE_LINE_COLOR[themeMode];

  return {
    silent: true,
    symbol: "none",
    animation: false,
    lineStyle: { color, type: "solid", width: 1 },
    label: { color, formatter: "{b}", position: "end" },
    data: markers.map(({ label, index }) => ({ name: label, xAxis: index })),
  };
}

/**
 * Makes the series of the chart. With many datasets, a series gives one
 * series for each dataset. A combined series uses the combined dataset, which
 * is the last dataset.
 */
function getSeries(
  dataset: TimeseriesDataset | TimeseriesDataset[],
  seriesProp: [Timeseries, ...Timeseries[]],
  themeMode: ThemeMode,
  hasCombinedDataset: boolean
) {
  if (Array.isArray(dataset)) {
    const datasets = hasCombinedDataset ? dataset.slice(0, -1) : dataset;

    return seriesProp.flatMap(({ color, showArea, combined, ...series }) => {
      const style = getSeriesStyle({ color, showArea }, themeMode);
      const encode = { x: "timestamp", y: series.metric };

      if (combined) {
        const combinedDataset = dataset[dataset.length - 1];

        return [
          {
            ...series,
            ...style,
            datasetIndex: dataset.length - 1,
            datasetId: combinedDataset?.id,
            id: combinedDataset?.id,
            encode,
          },
        ];
      }

      return datasets.map((d, i) => ({
        ...series,
        ...style,
        datasetIndex: i,
        datasetId: d.id,
        id: d.id,
        encode,
      }));
    });
  }

  return seriesProp.map(({ color, showArea, combined: _, ...series }) => ({
    ...series,
    ...getSeriesStyle({ color, showArea }, themeMode),
    encode: { x: "timestamp", y: series.metric },
  }));
}

export const TimeseriesChartBase: FC<TimeseriesChartBaseProps> = ({
  dataset: datasetProp,
  yAxis,
  y2Axis,
  timeseries,
  markers,
  displayUnit: displayUnitProp,
  gasPerBlob,
  headerControls,
  hideTitleUnit,
  ...restProps
}) => {
  // The values of an axis in wei can show in any Ether unit. The first unit
  // is the unit of the chart.
  const hasEtherUnit = isWeiAxis(yAxis);
  const [selectedUnit, setSelectedUnit] = useState<EtherUnit>(
    (hasEtherUnit ? (yAxis.displayUnit as EtherUnit | undefined) : undefined) ??
      "wei"
  );
  const displayUnit = displayUnitProp ?? selectedUnit;
  const hasUnitSelect = hasEtherUnit && displayUnitProp === undefined;
  const { resolvedTheme } = useTheme();
  const themeMode = resolvedTheme as ThemeMode;
  const hasCombinedDataset =
    Array.isArray(datasetProp) &&
    !!datasetProp.length &&
    !!timeseries?.some(({ combined }) => combined);
  const totalColumn = restProps.tooltipOpts?.totalColumn;
  const dataset = useMemo(() => {
    // The tooltip can read its total from a computed column too.
    const derivedMetrics = [
      ...new Set([
        ...(timeseries ?? []).map(({ metric }) => metric),
        ...(totalColumn ? [totalColumn as ChartMetric] : []),
      ]),
    ].filter(isComputedMetric);
    const datasets =
      hasCombinedDataset && Array.isArray(datasetProp)
        ? [
            ...datasetProp,
            combineDatasets(
              datasetProp,
              (timeseries ?? [])
                .filter(({ combined }) => combined)
                .flatMap(({ metric }) => getMetricColumns(metric))
            ),
          ]
        : datasetProp;

    if (!datasets || !derivedMetrics.length) {
      return datasets;
    }

    const transform = (d: TimeseriesDataset) =>
      addComputedColumns(d, derivedMetrics, { gasPerBlob });

    return Array.isArray(datasets)
      ? datasets.map(transform)
      : transform(datasets);
  }, [datasetProp, timeseries, hasCombinedDataset, totalColumn, gasPerBlob]);
  // All the datasets of a chart have the same granularity.
  const granularity = Array.isArray(datasetProp)
    ? datasetProp[0]?.granularity
    : datasetProp?.granularity;
  const series = useMemo(() => {
    if (!dataset || !timeseries) {
      return undefined;
    }

    const chartSeries = getSeries(
      dataset,
      timeseries,
      themeMode,
      hasCombinedDataset
    );
    const firstDataset = Array.isArray(dataset) ? dataset[0] : dataset;
    const placedMarkers =
      markers && firstDataset
        ? placeChartMarkers(markers, firstDataset.source.timestamp, granularity)
        : [];
    const [firstSeries, ...otherSeries] = chartSeries;

    if (!firstSeries || !placedMarkers.length) {
      return chartSeries;
    }

    // One series draws the lines. The other series need no copy of them.
    return [
      {
        ...firstSeries,
        markLine: createMarkerLine(placedMarkers, themeMode),
      },
      ...otherSeries,
    ];
  }, [
    dataset,
    timeseries,
    themeMode,
    hasCombinedDataset,
    markers,
    granularity,
  ]);
  const axes = useMemo<ChartBaseProps["axes"]>(
    () => ({
      x: {
        type: "time",
        granularity,
      },
      y: hasEtherUnit ? withDisplayUnit(yAxis, displayUnit) : yAxis,
      // A right axis in wei shows the same unit as the left axis.
      y2: hasEtherUnit ? withDisplayUnit(y2Axis, displayUnit) : y2Axis,
    }),
    [granularity, yAxis, y2Axis, hasEtherUnit, displayUnit]
  );

  return (
    <Card compact>
      <ChartBase
        axes={axes}
        dataset={dataset}
        series={series}
        {...restProps}
        // A unit selector shows the unit, so the title does not.
        hideTitleUnit={hideTitleUnit || hasEtherUnit}
        headerControls={
          hasUnitSelect ? (
            <div className="flex items-center gap-3">
              <EtherUnitSelect
                value={selectedUnit}
                onChange={setSelectedUnit}
              />
              {headerControls}
            </div>
          ) : (
            headerControls
          )
        }
      />
    </Card>
  );
};
