import dayjs from "@blobscan/dayjs";

import { combineDatasets } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesDataset } from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesGranularity, TimeseriesMetric } from "~/types";

/** The metrics that the per-period usage needs. */
export const PERIOD_USAGE_METRICS = [
  "totalBlobs",
  "totalBlobUsageSize",
  "totalBlobSize",
] as const satisfies readonly TimeseriesMetric[];

/** A usage size of one period. */
export type PeriodUsage = {
  /** The usage size, in bytes. */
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

/** The total usage sizes of the periods. */
export type PeriodTotalUsageStats = PeriodUsageExtremes & {
  /** The average total usage size of one period, in bytes. */
  average: number;
  /** The largest full size of the blobs of one period, in bytes. */
  maxBlobSize: number;
};

type PeriodRow = {
  at: Date;
  blobs: number;
  usage: number;
  size: number;
};

type Source = Record<string, unknown[] | undefined>;

function toArray(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
  if (!datasets) {
    return undefined;
  }

  return Array.isArray(datasets) ? datasets : [datasets];
}

/**
 * Returns the blobs, the usage size and the full size of each period. The
 * datasets of the selected categories and rollups are added first, so each
 * period has the values of the selection. A period with no blobs is not
 * used. The current period is not complete, so it is not used.
 */
function getPeriodRows(datasets?: TimeseriesDataset | TimeseriesDataset[]) {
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
  const rows: PeriodRow[] = [];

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

    rows.push({
      at,
      blobs,
      usage: Number(usage),
      size: Number(source.totalBlobSize?.[i] ?? 0),
    });
  });

  return { rows, granularity: combined.granularity };
}

/**
 * Returns the lowest and the highest value of the periods. When many periods
 * have the same value, the first one is used.
 */
function getExtremes(
  rows: PeriodRow[],
  valueOf: (row: PeriodRow) => number
): Pick<PeriodUsageExtremes, "min" | "max"> | undefined {
  let min: PeriodUsage | undefined;
  let max: PeriodUsage | undefined;

  rows.forEach((row) => {
    const value = valueOf(row);

    if (!min || value < min.value) {
      min = { value, at: row.at };
    }

    if (!max || value > max.value) {
      max = { value, at: row.at };
    }
  });

  return min && max ? { min, max } : undefined;
}

/**
 * Returns the periods with the lowest and the highest average usage size of
 * a blob. See getPeriodRows for the periods that are used.
 */
export function getPeriodUsageExtremes(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): PeriodUsageExtremes | undefined {
  const periods = getPeriodRows(datasets);
  const extremes =
    periods && getExtremes(periods.rows, ({ usage, blobs }) => usage / blobs);

  return extremes && { ...extremes, granularity: periods.granularity };
}

/**
 * Returns the periods with the lowest and the highest total usage size, the
 * average total of a period, and the largest full size of the blobs of a
 * period. See getPeriodRows for the periods that are used.
 */
export function getPeriodTotalUsageStats(
  datasets?: TimeseriesDataset | TimeseriesDataset[]
): PeriodTotalUsageStats | undefined {
  const periods = getPeriodRows(datasets);
  const extremes = periods && getExtremes(periods.rows, ({ usage }) => usage);

  if (!periods || !extremes) {
    return undefined;
  }

  const { rows, granularity } = periods;
  const totalUsage = rows.reduce((acc, { usage }) => acc + usage, 0);

  return {
    ...extremes,
    granularity,
    average: totalUsage / rows.length,
    maxBlobSize: Math.max(...rows.map(({ size }) => size)),
  };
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
