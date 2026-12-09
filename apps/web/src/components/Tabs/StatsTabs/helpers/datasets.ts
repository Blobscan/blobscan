import { useMemo } from "react";

import { BLOB_SPACE_CAPACITY_METRICS } from "~/components/TimeseriesCharts/blob-space-capacity";
import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import {
  combineDatasets,
  isRollupDatasetId,
  ROLLUP_CATEGORY_DATASET_ID,
  toSingleDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesMetric } from "~/types";
import type { StatsQuery, StatsSectionProps } from "../types";

/** The metrics of the filtered query that the blob space charts use. */
export const SELECTION_BLOB_SPACE_METRICS = [
  "totalBlobs",
  "totalBlobGasUsed",
  ...BLOB_USAGE_TOTAL_METRICS,
] as const satisfies readonly TimeseriesMetric[];

type Source = Record<string, unknown[] | undefined>;

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

function toTime(timestamp: unknown) {
  return new Date(timestamp as string | number | Date).getTime();
}

/**
 * Adds the datasets of the selected categories and rollups into one dataset,
 * with the sum of each metric in each period. The default metrics are the
 * blob counts and the blob gas used.
 */
export function combineSelection(
  datasets?: TimeseriesDataset | TimeseriesDataset[],
  metrics: readonly TimeseriesMetric[] = SELECTION_BLOB_SPACE_METRICS
): TimeseriesDataset | undefined {
  const selection = toArray(datasets);

  return selection ? combineDatasets(selection, [...metrics]) : undefined;
}

/**
 * Puts the counts of a selection on the periods of the network. The query
 * of a selection has only the periods where the selection has a row, so a
 * period with no row is not in its dataset. The result has all the periods
 * of the global dataset, and a period with no value has zero. Use it only
 * for a count, where no row means zero.
 */
export function fillEmptyPeriods(
  selection: TimeseriesDataset,
  global: TimeseriesDataset,
  metrics: readonly TimeseriesMetric[]
): TimeseriesDataset {
  const source = selection.source as unknown as Source;
  const indexes = new Map(
    (source.timestamp ?? []).map((t, i) => [toTime(t), i])
  );
  const timestamps = (global.source as unknown as Source).timestamp ?? [];
  const columns = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      timestamps.map((t) => {
        const i = indexes.get(toTime(t));
        const value = i === undefined ? undefined : source[metric]?.[i];

        return value === null || value === undefined ? 0 : Number(value);
      }),
    ])
  );

  return {
    ...selection,
    granularity: global.granularity,
    currentPeriod: global.currentPeriod,
    source: { timestamp: timestamps, ...columns },
  } as TimeseriesDataset;
}

/**
 * Adds the blob space utilization of the selection to its dataset. The blob
 * gas limit and target are network-wide values, so they come from the global
 * dataset, by the timestamp of each period. The utilization is the blob gas
 * used of the selection divided by the limit, the same as the card.
 */
export function addSelectionUtilization(
  selection: TimeseriesDataset,
  global: TimeseriesDataset
): TimeseriesDataset {
  const globalSource = global.source as unknown as Source;
  const globalIndexes = new Map(
    (globalSource.timestamp ?? []).map((t, i) => [toTime(t), i])
  );
  const source = selection.source as unknown as Source;
  const timestamps = source.timestamp ?? [];
  const capacityColumns = Object.fromEntries(
    BLOB_SPACE_CAPACITY_METRICS.map((metric) => [
      metric,
      timestamps.map((t) => {
        const i = globalIndexes.get(toTime(t));
        const value = i === undefined ? undefined : globalSource[metric]?.[i];

        return value === null || value === undefined ? null : Number(value);
      }),
    ])
  ) as Record<(typeof BLOB_SPACE_CAPACITY_METRICS)[number], (number | null)[]>;
  const used = source.totalBlobGasUsed ?? [];
  const utilization = timestamps.map((_, i) => {
    const gasUsed = used[i];
    const limit = capacityColumns.totalBlobGasLimit[i];

    return gasUsed === null || gasUsed === undefined || !limit
      ? null
      : Number(gasUsed) / limit;
  });

  return {
    ...selection,
    source: {
      ...selection.source,
      ...capacityColumns,
      blobSpaceUtilization: utilization,
    },
  } as TimeseriesDataset;
}

/**
 * Adds the datasets of the rollups into one dataset of the rollup category,
 * for a chart that shows the categories and not each rollup. The other
 * datasets do not change. The sum is correct only for a metric that counts
 * each item in one rollup, for example the active senders.
 */
export function combineRollups(
  datasets: TimeseriesDataset | TimeseriesDataset[] | undefined,
  columns: TimeseriesMetric[]
): TimeseriesDataset[] | undefined {
  const all = toArray(datasets);
  const rollups = all?.filter((d) => isRollupDatasetId(d.id)) ?? [];

  if (!all || !rollups.length) {
    return all;
  }

  return [
    { ...combineDatasets(rollups, columns), id: ROLLUP_CATEGORY_DATASET_ID },
    ...all.filter((d) => !rollups.includes(d)),
  ];
}

/**
 * The data of the blob usage size distribution chart. Without a filter, it is
 * the network-wide data. With a filter, it adds up the usage ranges of the
 * selected rows.
 */
export function useDistributionQuery({
  categorized,
  global,
  isFiltered,
}: StatsSectionProps): StatsQuery {
  const { datasets: categorizedDatasets, isLoading: isCategorizedLoading } =
    categorized;
  const { datasets: globalDatasets, isLoading: isGlobalLoading } = global;

  return useMemo(
    () =>
      isFiltered
        ? {
            datasets: combineSelection(categorizedDatasets),
            isLoading: isCategorizedLoading,
          }
        : { datasets: globalDatasets, isLoading: isGlobalLoading },
    [
      categorizedDatasets,
      isCategorizedLoading,
      globalDatasets,
      isGlobalLoading,
      isFiltered,
    ]
  );
}

/**
 * The data of the blob space utilization chart. Without a filter, it is the
 * network-wide data. With a filter, it divides the blob gas used of the
 * selected rows by the blob gas limit of the network.
 */
export function useUtilizationQuery({
  categorized,
  global,
  isFiltered,
}: StatsSectionProps): StatsQuery {
  const { datasets: categorizedDatasets, isLoading: isCategorizedLoading } =
    categorized;
  const { datasets: globalDatasets, isLoading: isGlobalLoading } = global;

  return useMemo(() => {
    if (!isFiltered) {
      return { datasets: globalDatasets, isLoading: isGlobalLoading };
    }

    const selection = combineSelection(categorizedDatasets);
    const globalDataset = toSingleDataset(globalDatasets);

    return {
      datasets:
        selection && globalDataset
          ? addSelectionUtilization(selection, globalDataset)
          : undefined,
      isLoading: isCategorizedLoading || isGlobalLoading,
    };
  }, [
    categorizedDatasets,
    isCategorizedLoading,
    globalDatasets,
    isGlobalLoading,
    isFiltered,
  ]);
}
