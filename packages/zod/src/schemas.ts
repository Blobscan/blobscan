import { z } from "zod";

// We use this workaround instead of z.coerce.boolean.default(false)
// because it considers as "true" any value different than "false"
// (including the empty string).
export const booleanSchema = z
  .string()
  .refine((s) => s === "true" || s === "false")
  .transform((s) => s === "true");

/**
 * The time frames of the stats.
 */
export const timeFrameSchema = z.enum([
  "1d",
  "7d",
  "15d",
  "30d",
  "90d",
  "180d",
  "365d",
  "All",
]);

export type TimeFrame = z.infer<typeof timeFrameSchema>;

/**
 * The rolling windows of the rankings. `1d` uses hourly periods. `7d` and
 * `30d` use daily periods.
 */
export const rankingTimeFrameSchema = timeFrameSchema.extract([
  "1d",
  "7d",
  "30d",
]);

export type RankingTimeFrame = z.infer<typeof rankingTimeFrameSchema>;

/**
 * The types of ranked entity.
 */
export const rankedEntityTypeSchema = z.enum(["rollup", "address"]);

export type RankedEntityType = z.infer<typeof rankedEntityTypeSchema>;

/**
 * The categories of the ranked senders. `rollup` is the senders with a
 * rollup label. `other` is the senders with no rollup label.
 */
export const rankingCategorySchema = z.enum(["rollup", "other"]);

export type RankingCategory = z.infer<typeof rankingCategorySchema>;

/**
 * The metrics that can order a ranking.
 */
export const rankingMetricSchema = z.enum([
  "blobs",
  "transactions",
  "fees",
  "usageSize",
]);

export type RankingMetric = z.infer<typeof rankingMetricSchema>;

/**
 * The length of one period of a timeseries. Each granularity has its own
 * metrics table.
 */
export const metricsGranularitySchema = z.enum([
  "hour",
  "day",
  "week",
  "month",
  "year",
]);

export type MetricsGranularity = z.infer<typeof metricsGranularitySchema>;
