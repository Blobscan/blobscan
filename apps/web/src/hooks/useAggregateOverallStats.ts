import { useMemo } from "react";

import { BLOB_SPACE_CAPACITY_METRICS } from "~/components/TimeseriesCharts/blob-space-capacity";
import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import type { OverallStats } from "~/types";
import { performDiv } from "~/utils";
import { withoutCoveredRollups } from "./useStatsFilters";
import type { StatsFilters } from "./useStatsFilters";

type Metrics = OverallStats["metrics"];

export type AggregatedMetrics = {
  [K in keyof Metrics]?: NonNullable<Metrics[K]>;
};

type NumberMetricName = {
  [K in keyof AggregatedMetrics]: AggregatedMetrics[K] extends
    | number
    | undefined
    ? K
    : never;
}[keyof AggregatedMetrics];

type BigIntMetricName = {
  [K in keyof AggregatedMetrics]: AggregatedMetrics[K] extends
    | bigint
    | undefined
    ? K
    : never;
}[keyof AggregatedMetrics];

const NUMBER_TOTALS = [
  "totalBlobs",
  "totalTransactions",
  "totalUniqueBlobs",
  "totalUniqueReceivers",
  "totalUniqueSenders",
  "totalBlobAsCalldataFeeUsd",
  "totalBlobBaseFeeUsd",
  "totalBlobMaxFeeUsd",
  ...BLOB_USAGE_TOTAL_METRICS,
] as const satisfies readonly NumberMetricName[];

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
] as const satisfies readonly BigIntMetricName[];

// Metrics that only the global row has. They do not change with the selected
// rollups, so the aggregation copies them from the global row.
const GLOBAL_ONLY_METRICS = [
  "avgBlobGasPrice",
  "maxBlobGasPrice",
  "minBlobGasPrice",
  "avgEthPrice",
  "maxEthPrice",
  "minEthPrice",
  "maxBlobGasPriceAt",
  "minBlobGasPriceAt",
  "maxEthPriceAt",
  "minEthPriceAt",
  "totalBlobGasPrice",
  "totalBlocks",
  ...BLOB_SPACE_CAPACITY_METRICS,
] as const satisfies readonly (keyof AggregatedMetrics)[];

export function toAggregatedMetrics(metrics: Metrics): AggregatedMetrics {
  return Object.fromEntries(
    Object.entries(metrics).map(([name, value]) => [name, value ?? undefined])
  ) as AggregatedMetrics;
}

// A generic key lets TypeScript match the value type to the target type. A
// loop over a union of keys cannot do that.
function copyMetric<K extends keyof AggregatedMetrics>(
  target: AggregatedMetrics,
  source: AggregatedMetrics,
  name: K
) {
  target[name] = source[name];
}

// Returns undefined when no row has a value (e.g. global-only metrics on
// rollup rows)
function sumNumbers(values: (number | null | undefined)[]) {
  const present = values.filter((v): v is number => v != null);

  return present.length ? present.reduce((acc, v) => acc + v, 0) : undefined;
}

function sumBigInts(values: (bigint | null | undefined)[]) {
  const present = values.filter((v): v is bigint => v != null);

  return present.length
    ? present.reduce((acc, v) => acc + v, BigInt(0))
    : undefined;
}

/**
 * Returns the blob gas used as a part of the blob gas limit (or target), the
 * same as the generated utilization columns in the database.
 */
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

export type OverallStatsFilters = StatsFilters;

function isSelectedRow(
  dimension: OverallStats["dimension"],
  { categories = [], rollups = [] }: OverallStatsFilters
) {
  if (dimension.type === "category") {
    return categories.includes("all") || categories.includes(dimension.name);
  }

  if (dimension.type === "rollup") {
    return rollups.includes("all") || rollups.includes(dimension.name);
  }

  return false;
}

/**
 * Adds the overall stats of the selected categories and rollups. Without a
 * filter, it gives the global row. The metrics that only the global row has
 * are always the global values.
 */
export function aggregateOverallStats(
  filters: OverallStatsFilters,
  overallStats?: OverallStats[]
): AggregatedMetrics | undefined {
  if (!overallStats) {
    return;
  }

  const globalMetrics = overallStats.find(
    (s) => s.dimension.type === "global"
  )?.metrics;

  if (!filters.categories?.length && !filters.rollups?.length) {
    return globalMetrics ? toAggregatedMetrics(globalMetrics) : undefined;
  }

  const selectedFilters = withoutCoveredRollups(filters);
  const selectedMetrics = overallStats
    .filter(({ dimension }) => isSelectedRow(dimension, selectedFilters))
    .map(({ metrics }) => metrics);

  const aggregations = {} as AggregatedMetrics;

  for (const name of NUMBER_TOTALS) {
    aggregations[name] = sumNumbers(selectedMetrics.map((m) => m[name]));
  }

  for (const name of BIGINT_TOTALS) {
    aggregations[name] = sumBigInts(selectedMetrics.map((m) => m[name]));
  }

  // A row with blobs but no range counts has an hour without them (see
  // aggregate.sql). A sum without that row is too small. Thus the range
  // counts of the selection are unknown.
  const hasIncompleteRanges = selectedMetrics.some(
    (m) =>
      m.totalBlobs != null &&
      BLOB_USAGE_TOTAL_METRICS.some((name) => m[name] == null)
  );

  if (hasIncompleteRanges) {
    for (const name of BLOB_USAGE_TOTAL_METRICS) {
      aggregations[name] = undefined;
    }
  }

  const globalAggregations = globalMetrics
    ? toAggregatedMetrics(globalMetrics)
    : {};

  for (const name of GLOBAL_ONLY_METRICS) {
    copyMetric(aggregations, globalAggregations, name);
  }

  // Same denominators as the generated average columns in the database
  const { totalTransactions, totalBlobs } = aggregations;

  aggregations.avgBlobBaseFee = avg(
    aggregations.totalBlobBaseFee,
    totalTransactions
  );
  aggregations.avgBlobMaxFee = avg(
    aggregations.totalBlobMaxFee,
    totalTransactions
  );
  aggregations.avgBlobAsCalldataFee = avg(
    aggregations.totalBlobAsCalldataFee,
    totalTransactions
  );
  aggregations.avgBlobAsCalldataMaxFee = avg(
    aggregations.totalBlobAsCalldataMaxFee,
    totalTransactions
  );
  aggregations.avgMaxBlobGasFee = avg(
    aggregations.totalMaxBlobGasFee,
    totalTransactions
  );
  aggregations.avgBlobUsageSize = avg(
    aggregations.totalBlobUsageSize,
    totalBlobs
  );
  // The blob space of the network is global. Thus the utilization of the
  // selected rows is their part of the blob space of the network.
  aggregations.blobSpaceUtilization = utilization(
    aggregations.totalBlobGasUsed,
    aggregations.totalBlobGasLimit
  );
  aggregations.blobSpaceTargetUtilization = utilization(
    aggregations.totalBlobGasUsed,
    aggregations.totalBlobGasTarget
  );

  return aggregations;
}

export function useAggregateOverallStats(
  filters: OverallStatsFilters,
  overallStats?: OverallStats[]
): AggregatedMetrics | undefined {
  const { categories, rollups } = filters;

  return useMemo(
    () => aggregateOverallStats({ categories, rollups }, overallStats),
    [categories, rollups, overallStats]
  );
}
