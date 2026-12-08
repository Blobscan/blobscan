import {
  rankingCategorySchema,
  rankingMetricSchema,
  rankingTimeFrameSchema,
  z,
} from "@blobscan/zod";
import type {
  RankedEntityType,
  RankingCategory,
  RankingMetric,
  RankingTimeFrame,
} from "@blobscan/zod";

// The API and the web app use the same ranking schemas.
export { rankingCategorySchema, rankingMetricSchema, rankingTimeFrameSchema };
export type {
  RankedEntityType,
  RankingCategory,
  RankingMetric,
  RankingTimeFrame,
};

export const DEFAULT_RANKING_TIME_FRAME: RankingTimeFrame = "1d";

// On the Rankings page, the category `rollup` shows the rollups and the
// category `other` shows the sender addresses with no rollup label.
export const DEFAULT_RANKING_CATEGORY: RankingCategory = "rollup";

// An incorrect value in the URL becomes "not set", so that the page uses
// the default value and still loads.
export const rankingsParamsSchema = z.object({
  timeFrame: rankingTimeFrameSchema.optional().catch(undefined),
  category: rankingCategorySchema.optional().catch(undefined),
});
