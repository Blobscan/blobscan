import dayjs from "@blobscan/dayjs";

import { combineDatasets } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesGranularity, TimeseriesMetric } from "~/types";

/** The metrics that the per-period average usage size needs. */
export const PERIOD_USAGE_METRICS = [
  "totalBlobs",
  "totalBlobUsageSize",
] as const satisfies readonly TimeseriesMetric[];

/** The average usage size of the blobs of one period. */
export type PeriodUsage = {
  /** The average usage size of a blob in the period, in bytes. */
  value: number;
  /** The start of the period. */
  at: Date;
};

export type PeriodUsageExtremes = {
  min: PeriodUsage;
  max: PeriodUsage;
  /** The length of the periods. */
  granularity?: TimeseriesGranularity;
};

type Source = Record<string, unknown[] | undefined>;

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

/**
 * Returns the periods with the lowest and the highest average usage size of
 * a blob. The datasets of the selected categories and rollups are added
 * first, so each period has the average of the selection. A period with no
 * blobs has no average. The current period is not complete, so it is not
 * used. When many periods have the same value, the first one is used.
 */
export function getPeriodUsageExtremes(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): PeriodUsageExtremes | undefined {
  const selection = toArray(datasets);

  if (!selection?.length) {
    return undefined;
  }

  const combined = combineDatasets(selection, [...PERIOD_USAGE_METRICS]);
  const source = combined.source as unknown as Source;
  const timestamps = source.timestamp ?? [];
  const currentPeriodTime = combined.currentPeriod?.timestamp
    ? new Date(combined.currentPeriod.timestamp).getTime()
    : undefined;
  let min: PeriodUsage | undefined;
  let max: PeriodUsage | undefined;

  timestamps.forEach((timestamp, i) => {
    const at = new Date(timestamp as string | number | Date);
    const blobs = Number(source.totalBlobs?.[i] ?? 0);
    const usage = source.totalBlobUsageSize?.[i];

    if (
      at.getTime() === currentPeriodTime ||
      !blobs ||
      usage === null ||
      usage === undefined
    ) {
      return;
    }

    const value = Number(usage) / blobs;

    if (!min || value < min.value) {
      min = { value, at };
    }

    if (!max || value > max.value) {
      max = { value, at };
    }
  });

  return min && max
    ? { min, max, granularity: combined.granularity }
    : undefined;
}

const PERIOD_FORMATS: Record<TimeseriesGranularity, string> = {
  hour: "[on] MMM D, YYYY [at] HH:mm [UTC]",
  day: "[on] MMM D, YYYY",
  week: "[in the week of] MMM D, YYYY",
  month: "[in] MMMM YYYY",
  year: "[in] YYYY",
};

/** The text of the period of a value, for example "on Dec 3, 2026". */
export function formatPeriod(
  at: Date,
  granularity: TimeseriesGranularity = "day"
) {
  return dayjs.utc(at).format(PERIOD_FORMATS[granularity]);
}

const PERIOD_NAMES: Record<TimeseriesGranularity, string> = {
  hour: "hourly",
  day: "daily",
  week: "weekly",
  month: "monthly",
  year: "yearly",
};

/** The adjective of a period length, for example "daily". */
export function getPeriodName(granularity: TimeseriesGranularity = "day") {
  return PERIOD_NAMES[granularity];
}
