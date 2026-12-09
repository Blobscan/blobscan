import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import {
  getColumns,
  isIncompleteValue,
  isPresent,
  isRollupDatasetId,
  OTHER_CATEGORY_DATASET_ID,
  toDatasetId,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { OverallStats } from "~/types";
import { performDiv } from "~/utils";
import type { DimensionMetrics } from "../types";

type Metrics = OverallStats["metrics"];

/** The metrics that the cards of the stats sections show. */
export type AggregatedMetrics = {
  [K in keyof Metrics]?: NonNullable<Metrics[K]>;
};

type MetricName = keyof AggregatedMetrics;

type MetricNameOfType<T> = {
  [K in MetricName]: AggregatedMetrics[K] extends T | undefined ? K : never;
}[MetricName];

// The metrics of each category and rollup. The time frame total is the sum
// of all the periods of all the selected datasets.
const NUMBER_TOTALS = [
  "totalBlobs",
  "totalTransactions",
  "totalUniqueBlobs",
  "totalBlobAsCalldataFeeUsd",
  "totalBlobBaseFeeUsd",
  "totalBlobMaxFeeUsd",
  "totalUsdPricedTransactions",
  ...BLOB_USAGE_TOTAL_METRICS,
] as const satisfies readonly MetricNameOfType<number>[];

const BIGINT_TOTALS = [
  "totalBlobAsCalldataFee",
  "totalBlobAsCalldataGasUsed",
  "totalBlobAsCalldataMaxFee",
  "totalBlobBaseFee",
  "totalBlobGasUsed",
  "totalBlobMaxFee",
  "totalBlobSize",
  "totalBlobUsageSize",
  "totalMaxBlobGasFee",
] as const satisfies readonly MetricNameOfType<bigint>[];

// The execution fees of each category and rollup. They need execution fee
// data for all the transactions. When one period of a dataset has
// transactions but no execution fee, the time frame total is not known.
const EXECUTION_FEE_NUMBER_TOTALS = [
  "totalExecutionBaseFeeUsd",
  "totalPriorityFeeUsd",
] as const satisfies readonly MetricNameOfType<number>[];

const EXECUTION_FEE_BIGINT_TOTALS = [
  "totalExecutionBaseFee",
  "totalPriorityFee",
] as const satisfies readonly MetricNameOfType<bigint>[];

// The metrics that only the global dataset has. They are the same for all
// the categories and rollups.
const GLOBAL_NUMBER_TOTALS = [
  "totalBlocks",
  "totalChainBlocks",
  "totalEthPrice",
  "totalEthPriceCount",
] as const satisfies readonly MetricNameOfType<number>[];

const GLOBAL_BIGINT_TOTALS = [
  "totalBlobGasPrice",
  "totalBlobGasLimit",
  "totalBlobGasTarget",
] as const satisfies readonly MetricNameOfType<bigint>[];

/** The metrics of the categorized query of a detail page. */
export const TIME_FRAME_CATEGORIZED_METRICS = [
  ...NUMBER_TOTALS,
  ...BIGINT_TOTALS,
  ...EXECUTION_FEE_NUMBER_TOTALS,
  ...EXECUTION_FEE_BIGINT_TOTALS,
] as const;

/** The metrics of the global query of a detail page. */
export const TIME_FRAME_GLOBAL_METRICS = [
  ...GLOBAL_NUMBER_TOTALS,
  ...GLOBAL_BIGINT_TOTALS,
  "totalUniqueBlobs",
  "maxBlobGasPrice",
  "maxBlobGasPriceAt",
  "avgBlobGasPrice",
  "minBlobGasPrice",
  "maxEthPrice",
  "maxEthPriceAt",
  "avgEthPrice",
  "minEthPrice",
  "minEthPriceAt",
  "blobSpaceUtilization",
] as const;

export function toAggregatedMetrics(metrics: Metrics): AggregatedMetrics {
  return Object.fromEntries(
    Object.entries(metrics).map(([name, value]) => [name, value ?? undefined])
  ) as AggregatedMetrics;
}

/** The card metrics of the overview: the all-time values of the network. */
export function getOverallMetrics(
  overallStats?: OverallStats[]
): AggregatedMetrics | undefined {
  const globalMetrics = overallStats?.find(
    (s) => s.dimension.type === "global"
  )?.metrics;

  return globalMetrics ? toAggregatedMetrics(globalMetrics) : undefined;
}

/**
 * The card metrics of each rollup and of the "other" category on the
 * overview: their all-time values. The rollup category is not in the list,
 * because it is the sum of the rollups.
 */
export function getOverallDimensionMetrics(
  overallStats?: OverallStats[]
): DimensionMetrics[] | undefined {
  return overallStats?.flatMap(({ dimension, metrics }) => {
    const id = toDatasetId(dimension);

    return isRollupDatasetId(id) || id === OTHER_CATEGORY_DATASET_ID
      ? [{ id, metrics: toAggregatedMetrics(metrics) }]
      : [];
  });
}

function columnValues(datasets: TimeseriesDataset[], metric: string) {
  return datasets.flatMap((d) => getColumns(d)[metric] ?? []);
}

// Returns undefined when no period has a value.
function sumNumbers(values: unknown[]) {
  const present = values.filter(isPresent);

  return present.length
    ? present.reduce<number>((acc, v) => acc + Number(v), 0)
    : undefined;
}

/**
 * True when a period with blobs has no value for one of the metrics. A sum
 * without that period is too small, so the total of the metric is not known.
 */
function hasBlobPeriodWithout(
  datasets: TimeseriesDataset[],
  names: readonly string[]
) {
  return datasets.some((d) => {
    const source = getColumns(d);

    return (source.totalBlobs ?? []).some(
      (blobs, i) =>
        isPresent(blobs) && names.some((name) => !isPresent(source[name]?.[i]))
    );
  });
}

function sumBigInts(values: unknown[]) {
  const present = values.filter(isPresent);

  return present.length
    ? present.reduce<bigint>((acc, v) => acc + BigInt(String(v)), BigInt(0))
    : undefined;
}

/**
 * Returns the largest (or the smallest) value of a column and the time of
 * that value, from the matching time column. The first period wins when
 * many periods have the same value.
 */
function findExtreme(
  dataset: TimeseriesDataset,
  metric: string,
  timeMetric: string | undefined,
  isLarger: (a: number, b: number) => boolean
) {
  const source = getColumns(dataset);
  const values = source[metric] ?? [];
  const times = timeMetric ? source[timeMetric] ?? [] : [];
  let index: number | undefined;

  values.forEach((value, i) => {
    if (!isPresent(value)) {
      return;
    }

    const current = index === undefined ? undefined : values[index];

    if (current === undefined || isLarger(Number(value), Number(current))) {
      index = i;
    }
  });

  if (index === undefined) {
    return { value: undefined, at: undefined };
  }

  const time = times[index];

  return {
    value: values[index],
    at: isPresent(time) ? new Date(time as string | number | Date) : undefined,
  };
}

/**
 * True when one period of a dataset has transactions but not the data that
 * the metric needs (see isIncompleteValue).
 */
function hasIncompleteValues(datasets: TimeseriesDataset[], metric: string) {
  return datasets.some((d) => {
    const source = getColumns(d);

    return (source.timestamp ?? []).some((_, i) =>
      isIncompleteValue(source, metric, i)
    );
  });
}

function utilization(used: bigint | undefined, capacity: bigint | undefined) {
  if (used === undefined || !capacity) {
    return undefined;
  }

  return Number(used) / Number(capacity);
}

function avg(total: bigint | undefined, count: number | undefined) {
  if (total === undefined || !count) {
    return undefined;
  }

  return performDiv(total, BigInt(count));
}

// A generic key lets TypeScript match the value type to the target type.
function setMetric<K extends MetricName>(
  target: AggregatedMetrics,
  name: K,
  value: AggregatedMetrics[K]
) {
  target[name] = value;
}

/**
 * Adds the averages and the utilization from the totals, with the same
 * denominators as the generated columns in the database.
 */
function addDerivedMetrics(metrics: AggregatedMetrics) {
  const { totalTransactions, totalBlobs, totalBlocks } = metrics;

  metrics.avgBlobBaseFee = avg(metrics.totalBlobBaseFee, totalTransactions);
  metrics.avgBlobMaxFee = avg(metrics.totalBlobMaxFee, totalTransactions);
  metrics.avgBlobAsCalldataFee = avg(
    metrics.totalBlobAsCalldataFee,
    totalTransactions
  );
  metrics.avgBlobAsCalldataMaxFee = avg(
    metrics.totalBlobAsCalldataMaxFee,
    totalTransactions
  );
  metrics.avgMaxBlobGasFee = avg(metrics.totalMaxBlobGasFee, totalTransactions);
  metrics.avgBlobUsageSize = avg(metrics.totalBlobUsageSize, totalBlobs);
  metrics.avgBlobGasPrice = avg(metrics.totalBlobGasPrice, totalBlocks);
  metrics.avgEthPrice =
    metrics.totalEthPrice !== undefined && metrics.totalEthPriceCount
      ? metrics.totalEthPrice / metrics.totalEthPriceCount
      : undefined;
  // The blob space of the network is global. With a filter, the utilization
  // is the part of the blob space of the network that the selection used.
  metrics.blobSpaceUtilization = utilization(
    metrics.totalBlobGasUsed,
    metrics.totalBlobGasLimit
  );
  metrics.blobSpaceTargetUtilization = utilization(
    metrics.totalBlobGasUsed,
    metrics.totalBlobGasTarget
  );
}

/**
 * The card metrics of a detail page: the totals of all the periods of the
 * time frame. The categorized datasets give the metrics of the selected
 * categories and rollups. The global dataset gives the metrics of the
 * network, for example the blocks and the blob gas price.
 */
export function aggregateTimeFrame(
  categorized: TimeseriesDataset[] | undefined,
  global: TimeseriesDataset | undefined,
  { isFiltered }: { isFiltered: boolean }
): AggregatedMetrics | undefined {
  if (!categorized || !global) {
    return;
  }

  const metrics: AggregatedMetrics = {};

  for (const name of NUMBER_TOTALS) {
    setMetric(metrics, name, sumNumbers(columnValues(categorized, name)));
  }

  for (const name of BIGINT_TOTALS) {
    setMetric(metrics, name, sumBigInts(columnValues(categorized, name)));
  }

  // A blob that first appears in transactions of two categories or rollups
  // is in the unique blobs of each of them, so the sum of the rows can count
  // it two times. Without a filter, the global row has the correct number.
  if (!isFiltered) {
    metrics.totalUniqueBlobs = sumNumbers(
      columnValues([global], "totalUniqueBlobs")
    );
  }

  // A period with blobs but no unique blobs is a period that has no count
  // yet. The total blobs include that period, so a sum without it shows its
  // blobs as duplicated blobs. The chart also shows no value for it.
  if (
    hasBlobPeriodWithout(isFiltered ? categorized : [global], [
      "totalUniqueBlobs",
    ])
  ) {
    metrics.totalUniqueBlobs = undefined;
  }

  for (const name of EXECUTION_FEE_NUMBER_TOTALS) {
    setMetric(
      metrics,
      name,
      hasIncompleteValues(categorized, name)
        ? undefined
        : sumNumbers(columnValues(categorized, name))
    );
  }

  for (const name of EXECUTION_FEE_BIGINT_TOTALS) {
    setMetric(
      metrics,
      name,
      hasIncompleteValues(categorized, name)
        ? undefined
        : sumBigInts(columnValues(categorized, name))
    );
  }

  // A period with blobs but no range counts is a period that Dagster did not
  // count yet. A sum without it is too small, so the ranges are unknown.
  if (hasBlobPeriodWithout(categorized, BLOB_USAGE_TOTAL_METRICS)) {
    for (const name of BLOB_USAGE_TOTAL_METRICS) {
      metrics[name] = undefined;
    }
  }

  for (const name of GLOBAL_NUMBER_TOTALS) {
    setMetric(metrics, name, sumNumbers(columnValues([global], name)));
  }

  // A period with blocks with blobs but no number of all the blocks is a
  // period that has no count of the chain blocks. A sum without it is too
  // small, so the number of all the blocks is unknown.
  const globalColumns = getColumns(global);
  const hasIncompleteChainBlocks = (globalColumns.totalBlocks ?? []).some(
    (blocks, i) =>
      isPresent(blocks) && !isPresent(globalColumns.totalChainBlocks?.[i])
  );

  if (hasIncompleteChainBlocks) {
    metrics.totalChainBlocks = undefined;
  }

  for (const name of GLOBAL_BIGINT_TOTALS) {
    setMetric(metrics, name, sumBigInts(columnValues([global], name)));
  }

  const larger = (a: number, b: number) => a > b;
  const smaller = (a: number, b: number) => a < b;
  const maxGasPrice = findExtreme(
    global,
    "maxBlobGasPrice",
    "maxBlobGasPriceAt",
    larger
  );
  const minGasPrice = findExtreme(
    global,
    "minBlobGasPrice",
    "minBlobGasPriceAt",
    smaller
  );
  const maxEthPrice = findExtreme(
    global,
    "maxEthPrice",
    "maxEthPriceAt",
    larger
  );
  const minEthPrice = findExtreme(
    global,
    "minEthPrice",
    "minEthPriceAt",
    smaller
  );

  metrics.maxBlobGasPrice = isPresent(maxGasPrice.value)
    ? BigInt(String(maxGasPrice.value))
    : undefined;
  metrics.maxBlobGasPriceAt = maxGasPrice.at;
  metrics.minBlobGasPrice = isPresent(minGasPrice.value)
    ? BigInt(String(minGasPrice.value))
    : undefined;
  metrics.minBlobGasPriceAt = minGasPrice.at;
  metrics.maxEthPrice = isPresent(maxEthPrice.value)
    ? Number(maxEthPrice.value)
    : undefined;
  metrics.maxEthPriceAt = maxEthPrice.at;
  metrics.minEthPrice = isPresent(minEthPrice.value)
    ? Number(minEthPrice.value)
    : undefined;
  metrics.minEthPriceAt = minEthPrice.at;

  addDerivedMetrics(metrics);

  return metrics;
}

/**
 * The card metrics of each selected category and rollup on a detail page:
 * the totals of the time frame for each categorized dataset.
 */
export function aggregateTimeFrameByDimension(
  categorized: TimeseriesDataset[] | undefined,
  global: TimeseriesDataset | undefined
): DimensionMetrics[] | undefined {
  if (!categorized || !global) {
    return;
  }

  return categorized.flatMap((dataset) => {
    // The metrics of one row are the same as the metrics of a filter with
    // only that row: its unique blobs are its own.
    const metrics = aggregateTimeFrame([dataset], global, { isFiltered: true });

    return metrics ? [{ id: dataset.id, metrics }] : [];
  });
}
