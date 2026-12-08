import { z } from "@blobscan/zod";

import { chartTimeFrameSchema } from "./filters";
import { sortSchema } from "./sort";

// The rolling windows of the rankings. The API accepts only these time
// frames (see `rankings.get` in @blobscan/api).
export const rankingTimeFrameSchema = chartTimeFrameSchema.extract([
  "1d",
  "7d",
  "30d",
]);

export type RankingTimeFrame = z.infer<typeof rankingTimeFrameSchema>;

export const DEFAULT_RANKING_TIME_FRAME: RankingTimeFrame = "1d";

// The metrics that can order a ranking.
export const rankingMetricSchema = z.enum([
  "blobs",
  "transactions",
  "fees",
  "usageSize",
]);

export type RankingMetric = z.infer<typeof rankingMetricSchema>;

export const DEFAULT_RANKING_METRIC: RankingMetric = "blobs";

// The API gives 50 rows at most.
export const RANKING_PAGE_SIZES = [10, 25, 50] as const;

export const DEFAULT_RANKING_PAGE_SIZE = 25;

// An incorrect value in the URL becomes "not set", so that the page uses
// the default value and still loads.
export const rankingTimeFrameParamSchema = z.object({
  timeFrame: rankingTimeFrameSchema.optional().catch(undefined),
});

export const rankingTableParamsSchema = rankingTimeFrameParamSchema.extend({
  metric: rankingMetricSchema.optional().catch(undefined),
  sort: sortSchema.optional().catch(undefined),
  p: z.coerce.number().int().positive().optional().catch(undefined),
  ps: z.coerce.number().int().positive().optional().catch(undefined),
});

export type RankingTableParams = z.infer<typeof rankingTableParamsSchema>;
