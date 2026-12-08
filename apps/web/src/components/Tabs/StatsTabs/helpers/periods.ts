import { useMemo } from "react";

import dayjs from "@blobscan/dayjs";

import type {
  ChartMetric,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import type { TimeseriesGranularity, TimeseriesMetric } from "~/types";
import type { StatsSectionProps } from "../types";

/** The value of a metric in one period. */
export type PeriodValue = {
  value: number;
  /** The start of the period. */
  at: Date;
};

export type PeriodValueExtremes = {
  min: PeriodValue;
  max: PeriodValue;
  /** The length of the periods. */
  granularity?: TimeseriesGranularity;
};

type Source = Record<string, unknown[] | undefined>;

/**
 * Returns the periods with the lowest and the highest values of a metric in
 * one dataset, for example the lowest and the highest daily average ETH
 * prices. A period with no value is not used. The current period is not
 * complete, so it is not used. When many periods have the same value, the
 * first one is used.
 */
export function getPeriodValueExtremes(
  dataset: TimeseriesDataset | undefined,
  metric: ChartMetric
): PeriodValueExtremes | undefined {
  if (!dataset) {
    return undefined;
  }

  const source = dataset.source as unknown as Source;
  const values = source[metric] ?? [];
  const currentPeriodTime = dataset.currentPeriod?.timestamp
    ? new Date(dataset.currentPeriod.timestamp).getTime()
    : undefined;
  let min: PeriodValue | undefined;
  let max: PeriodValue | undefined;

  (source.timestamp ?? []).forEach((timestamp, i) => {
    const at = new Date(timestamp as string | number | Date);
    const raw = values[i];

    if (
      at.getTime() === currentPeriodTime ||
      raw === null ||
      raw === undefined
    ) {
      return;
    }

    const value = Number(raw);

    if (!min || value < min.value) {
      min = { value, at };
    }

    if (!max || value > max.value) {
      max = { value, at };
    }
  });

  return min && max
    ? { min, max, granularity: dataset.granularity }
    : undefined;
}

function isPresent(value: unknown) {
  return value !== null && value !== undefined;
}

/**
 * The mean of a metric in the closed periods of a dataset. The current
 * period is not complete, so it is not used.
 */
export function getPeriodAverage(
  dataset: TimeseriesDataset | undefined,
  metric: ChartMetric
): number | undefined {
  if (!dataset) {
    return undefined;
  }

  const source = dataset.source as unknown as Source;
  const currentPeriodTime = dataset.currentPeriod?.timestamp
    ? new Date(dataset.currentPeriod.timestamp).getTime()
    : undefined;
  const values = (source[metric] ?? []).filter(
    (value, i) =>
      isPresent(value) &&
      new Date(source.timestamp?.[i] as string | number | Date).getTime() !==
        currentPeriodTime
  );

  return values.length
    ? values.reduce<number>((acc, value) => acc + Number(value), 0) /
        values.length
    : undefined;
}

/** The value of a metric in the last period of a dataset that has it. */
export function getLatestPeriodValue(
  dataset: TimeseriesDataset | undefined,
  metric: ChartMetric
): number | undefined {
  const values = (dataset?.source as unknown as Source | undefined)?.[metric];
  const latest = [...(values ?? [])].reverse().find(isPresent);

  return isPresent(latest) ? Number(latest) : undefined;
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

/**
 * The lowest and the highest values of a network-wide metric in one period
 * of the time frame, for example the lowest and the highest daily average
 * ETH prices. Only a detail page has them: the overview cards are all-time
 * values, and its charts show only the last days.
 */
export function useGlobalPeriodExtremes(
  { variant, global }: Pick<StatsSectionProps, "variant" | "global">,
  metric: TimeseriesMetric
): PeriodValueExtremes | undefined {
  const dataset =
    variant === "detail" && !Array.isArray(global.datasets)
      ? global.datasets
      : undefined;

  return useMemo(
    () => getPeriodValueExtremes(dataset, metric),
    [dataset, metric]
  );
}
