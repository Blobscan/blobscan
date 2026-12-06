import type {
  TimeseriesData,
  TimeseriesMetric,
  Chartable,
  NullableElements,
  Category,
  Rollup,
  Prettify,
  TimeseriesGranularity,
} from "~/types";
import type { Numerish } from "~/utils";
import type { Axis } from "../Charts/ChartBase";
import { BLOB_USAGE_SHARE_METRICS } from "./blob-usage-ranges";

/**
 * Aggregates the values of the series at one timestamp. A missing value
 * counts as zero. For example, a rollup has no value before its first day.
 */
export function aggregateValues(
  values: (Numerish | null | undefined)[],
  type: Axis["type"]
): number {
  if (!values.length) {
    return 0;
  }

  const normalizedValues = values.map((v) => Number(v ?? 0));

  switch (type) {
    case "count": {
      return normalizedValues.reduce((acc, value) => acc + value, 0);
    }
    case "average": {
      const total = normalizedValues.reduce((acc, value) => acc + value, 0);
      return total / values.length;
    }
    default:
      throw new Error(`Aggregation type "${type}" not supported`);
  }
}

type MetricDefinitions<T extends TimeseriesData> =
  T["series"][number]["metrics"];

type MetricDefinitionOf<
  T extends TimeseriesData,
  K extends keyof MetricDefinitions<T>
> = MetricDefinitions<T>[K];

/**
 * "combined" is the dataset that adds the values of all the datasets of a
 * chart (see combineDatasets).
 */
export type DatasetId =
  | "global"
  | "combined"
  | `category-${Category}`
  | `rollup-${Rollup}`;

export type TimeseriesDataset<T extends TimeseriesData = TimeseriesData> =
  Prettify<{
    id: DatasetId;
    /**
     * The length of each period. Each timestamp is the start of a period.
     */
    granularity?: TimeseriesGranularity;
    /**
     * The current period when the data includes it. The current period is not
     * complete, so its values are partial.
     */
    currentPeriod?: T["currentPeriod"];
    source: {
      timestamp: Date[];
    } & {
      [K in keyof MetricDefinitions<T>]: NullableElements<
        Chartable<MetricDefinitions<T>[K]>
      >;
    };
  }>;

function padSeries<S extends (string | number | null)[]>(
  series: S,
  offset: number,
  totalLength: number
): Array<S[number] | null> {
  const left = Math.max(0, offset);
  const right = Math.max(0, totalLength - (offset + series.length));

  return [
    ...Array.from({ length: left }, () => null),
    ...series,
    ...Array.from({ length: right }, () => null),
  ];
}

export function transformToDatasets<T extends TimeseriesData>({
  series,
  timestamps,
  granularity,
  currentPeriod,
}: T): TimeseriesDataset<T>[] {
  const allEmptySeries = series.every((s) => s.startTimestampIdx === undefined);

  if (allEmptySeries) {
    return [];
  }

  const datesets = series.map(({ dimension, metrics, startTimestampIdx }) => {
    const paddedMetrics = Object.entries(metrics).reduce(
      (acc, [metricName, metricValues]) => {
        const metricName_ = metricName as keyof MetricDefinitions<T>;
        const offset = startTimestampIdx ?? 0;
        const totalLength = timestamps.length;

        const sample = metricValues.find((v) => v !== null && v !== undefined);

        const metricValues_ = (
          typeof sample === "bigint"
            ? metricValues.map((v) => v?.toString() ?? null)
            : metricValues
        ) as (string | number | null)[];

        acc[metricName_] = padSeries(
          metricValues_,
          offset,
          totalLength
        ) as NullableElements<
          Chartable<MetricDefinitionOf<T, typeof metricName_>>
        >;

        return acc;
      },
      {} as {
        [K in keyof MetricDefinitions<T>]: NullableElements<
          Chartable<MetricDefinitions<T>[K]>
        >;
      }
    );

    return {
      id: (dimension.type === "global"
        ? "global"
        : `${dimension.type}-${dimension.name}`) as DatasetId,
      granularity,
      currentPeriod,
      source: {
        timestamp: timestamps,
        ...paddedMetrics,
      },
    };
  });

  return datesets;
}

/**
 * Metrics that the API does not return. A chart calculates each one from two
 * metrics of its dataset: the numerator divided by the denominator.
 */
export const DERIVED_METRICS = {
  // The database has no USD averages. The divisor is the count of the
  // transactions that have a USD fee, not totalTransactions: a transaction
  // with no ETH/USD price is not in totalBlobBaseFeeUsd.
  avgBlobBaseFeeUsd: {
    numerator: "totalBlobBaseFeeUsd",
    denominator: "totalUsdPricedTransactions",
  },
  // The API has avgBlobBaseFee only for the global dataset. This average
  // also works for the combined dataset of the categories and rollups.
  blobBaseFeePerTx: {
    numerator: "totalBlobBaseFee",
    denominator: "totalTransactions",
  },
  // The blob space utilization when the blob gas used is equal to the target:
  // the blob gas target divided by the blob gas limit. It changes only when a
  // fork changes the blob limits.
  blobSpaceUtilizationAtTarget: {
    numerator: "totalBlobGasTarget",
    denominator: "totalBlobGasLimit",
  },
  // The share of the blobs in each usage size range.
  ...BLOB_USAGE_SHARE_METRICS,
} as const satisfies Record<
  string,
  { numerator: TimeseriesMetric; denominator: TimeseriesMetric }
>;

export type DerivedMetric = keyof typeof DERIVED_METRICS;

export type ChartMetric = TimeseriesMetric | DerivedMetric;

export function isDerivedMetric(metric: ChartMetric): metric is DerivedMetric {
  return metric in DERIVED_METRICS;
}

/**
 * Adds a column to the dataset for each derived metric. A value is null when
 * the numerator is null or the denominator is null or zero.
 */
export function addDerivedColumns(
  dataset: TimeseriesDataset,
  metrics: DerivedMetric[]
) {
  const source = dataset.source as Record<string, unknown[] | undefined>;
  const columns = Object.fromEntries(
    metrics.map((metric) => {
      const { numerator, denominator } = DERIVED_METRICS[metric];
      const denominatorValues = source[denominator] ?? [];
      const values = (source[numerator] ?? []).map((value, i) => {
        const divisor = denominatorValues[i];

        return value === null ||
          value === undefined ||
          divisor === null ||
          divisor === undefined ||
          Number(divisor) === 0
          ? null
          : Number(value) / Number(divisor);
      });

      return [metric, values];
    })
  );

  return {
    ...dataset,
    source: { ...dataset.source, ...columns },
  } as TimeseriesDataset;
}

/** The dataset columns that a chart metric needs. */
export function getMetricColumns(metric: ChartMetric): TimeseriesMetric[] {
  if (isDerivedMetric(metric)) {
    const { numerator, denominator } = DERIVED_METRICS[metric];

    return [numerator, denominator];
  }

  return [metric];
}

/**
 * Makes one dataset that adds the values of the given columns of all the
 * datasets at each timestamp. A missing value counts as zero, but a column
 * with no value in any dataset stays null.
 */
export function combineDatasets(
  datasets: TimeseriesDataset[],
  columns: TimeseriesMetric[]
): TimeseriesDataset {
  const [first] = datasets;
  const timestamps = first?.source.timestamp ?? [];
  const sources = datasets.map(
    (d) => d.source as Record<string, unknown[] | undefined>
  );
  const combinedColumns = Object.fromEntries(
    [...new Set(columns)].map((column) => [
      column,
      timestamps.map((_, i) => {
        const values = sources
          .map((source) => source[column]?.[i])
          .filter((value) => value !== null && value !== undefined);

        return values.length
          ? values.reduce<number>((acc, value) => acc + Number(value), 0)
          : null;
      }),
    ])
  );

  return {
    id: "combined",
    granularity: first?.granularity,
    currentPeriod: first?.currentPeriod,
    source: { timestamp: timestamps, ...combinedColumns },
  } as TimeseriesDataset;
}
