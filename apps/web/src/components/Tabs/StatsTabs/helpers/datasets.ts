import { BLOB_SPACE_CAPACITY_METRICS } from "~/components/TimeseriesCharts/blob-space-capacity";
import { BLOB_USAGE_TOTAL_METRICS } from "~/components/TimeseriesCharts/blob-usage-ranges";
import { combineDatasets } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesMetric } from "~/types";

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
 * with the blob counts and the blob gas used of each period.
 */
export function combineSelection(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): TimeseriesDataset | undefined {
  const selection = toArray(datasets);

  return selection
    ? combineDatasets(selection, [...SELECTION_BLOB_SPACE_METRICS])
    : undefined;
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
