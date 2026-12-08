import { z } from "@blobscan/zod";

import { chartTimeFrameSchema } from "./filters";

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

// The categories of the Rankings page. `rollup` shows the rollups. `other`
// shows the sender addresses with no rollup label.
export const rankingCategorySchema = z.enum(["rollup", "other"]);

export type RankingCategory = z.infer<typeof rankingCategorySchema>;

export const DEFAULT_RANKING_CATEGORY: RankingCategory = "rollup";

// An incorrect value in the URL becomes "not set", so that the page uses
// the default value and still loads.
export const rankingsParamsSchema = z.object({
  timeFrame: rankingTimeFrameSchema.optional().catch(undefined),
  category: rankingCategorySchema.optional().catch(undefined),
});
