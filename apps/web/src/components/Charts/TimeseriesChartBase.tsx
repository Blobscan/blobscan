import type { FC } from "react";
import { useMemo } from "react";
import type {
  BarSeriesOption,
  LineSeriesOption,
  MarkLineComponentOption,
} from "echarts";
import { useTheme } from "next-themes";

import type { Prettify, ThemeMode } from "~/types";
import { Card } from "../Cards/Card";
import { REFERENCE_LINE_COLOR } from "../TimeseriesCharts/colors";
import { placeChartMarkers } from "../TimeseriesCharts/fork-markers";
import type {
  ChartMarker,
  PlacedChartMarker,
} from "../TimeseriesCharts/fork-markers";
import {
  addDerivedColumns,
  isDerivedMetric,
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
     * A metric of the dataset, or a derived metric that the chart calculates
     * from the dataset (see DERIVED_METRICS).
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
  };

type ThemeColor = Record<ThemeMode, string>;

export type TimeseriesChartProps = Prettify<
  Pick<
    ChartBaseProps,
    "headerControls" | "compact" | "size" | "skeletonOpts" | "isLoading"
  > & {
    dataset?: TimeseriesDataset | TimeseriesDataset[];
    /**
     * Points in time that the chart marks with a vertical line, for example
     * fork activations.
     */
    markers?: readonly ChartMarker[];
  }
>;

export type TimeseriesChartBaseProps = Prettify<
  Omit<ChartBaseProps, "axes" | "series" | "dataset"> & {
    dataset?: TimeseriesDataset | TimeseriesDataset[];
    timeseries?: [Timeseries, ...Timeseries[]];
    yAxis: Axis;
  } & Pick<TimeseriesChartProps, "markers">
>;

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

function getSeries(
  dataset: TimeseriesDataset | TimeseriesDataset[],
  seriesProp: [Timeseries, ...Timeseries[]],
  themeMode: ThemeMode
) {
  if (Array.isArray(dataset)) {
    return seriesProp.flatMap(({ color, showArea, ...series }) =>
      dataset.map((d, i) => ({
        ...series,
        ...getSeriesStyle({ color, showArea }, themeMode),
        datasetIndex: i,
        datasetId: d.id,
        id: d.id,
        encode: { x: "timestamp", y: series.metric },
      }))
    );
  }

  return seriesProp.map(({ color, showArea, ...series }) => ({
    ...series,
    ...getSeriesStyle({ color, showArea }, themeMode),
    encode: { x: "timestamp", y: series.metric },
  }));
}

export const TimeseriesChartBase: FC<TimeseriesChartBaseProps> = ({
  dataset: datasetProp,
  yAxis,
  timeseries,
  markers,
  ...restProps
}) => {
  const { resolvedTheme } = useTheme();
  const themeMode = resolvedTheme as ThemeMode;
  const dataset = useMemo(() => {
    const derivedMetrics = (timeseries ?? [])
      .map(({ metric }) => metric)
      .filter(isDerivedMetric);

    if (!datasetProp || !derivedMetrics.length) {
      return datasetProp;
    }

    const transform = (d: TimeseriesDataset) =>
      addDerivedColumns(d, derivedMetrics);

    return Array.isArray(datasetProp)
      ? datasetProp.map(transform)
      : transform(datasetProp);
  }, [datasetProp, timeseries]);
  // All the datasets of a chart have the same granularity.
  const granularity = Array.isArray(datasetProp)
    ? datasetProp[0]?.granularity
    : datasetProp?.granularity;
  const series = useMemo(() => {
    if (!dataset || !timeseries) {
      return undefined;
    }

    const chartSeries = getSeries(dataset, timeseries, themeMode);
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
  }, [dataset, timeseries, themeMode, markers, granularity]);
  const axes = useMemo<ChartBaseProps["axes"]>(
    () => ({
      x: {
        type: "time",
        granularity,
      },
      y: yAxis,
    }),
    [granularity, yAxis]
  );

  return (
    <Card compact>
      <ChartBase axes={axes} dataset={dataset} series={series} {...restProps} />
    </Card>
  );
};
