import { TRPCError } from "@trpc/server";

import { Prisma } from "@blobscan/db";
import {
  rankedEntityTypeSchema,
  rankingCategorySchema,
  rankingMetricSchema,
  rankingTimeFrameSchema,
  z,
} from "@blobscan/zod";

import type { TRPCContext } from "../../context";
import { publicProcedure } from "../../procedures";
import { cacheTRPCQuery, normalize } from "../../utils";
import type { RankingWindows, SeriesRow } from "./helpers";
import {
  findRankedRows,
  findKnownTotalFee,
  findSeriesRows,
  findTotals,
  getMetricValue,
  getRankingWindows,
  getShare,
  rankingMetricsSchema,
  serializeSums,
} from "./helpers";

// Dagster updates the metrics every 5 minutes. The cache keeps a result for
// 10 minutes, because a ranking does not have a live period.
const CACHE_TTL_SECONDS = 10 * 60;

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

const inputSchema = z.object({
  entity: rankedEntityTypeSchema.describe(
    "The type of the ranked entities: rollups or sender addresses."
  ),
  category: rankingCategorySchema
    .optional()
    .describe(
      "Only for the sender addresses. `rollup` gives only the senders with a rollup label. `other` gives only the senders with no rollup label. When not set, the ranking has all the senders."
    ),
  metric: rankingMetricSchema.describe(
    "The metric that orders the ranking. `fees` is the total fee: the blob fee, the execution base fee and the priority fee together."
  ),
  timeFrame: rankingTimeFrameSchema
    .default("1d")
    .describe(
      "The rolling window. `1d` uses hourly periods. `7d` and `30d` use daily periods. The current period is included, and its values are partial."
    ),
  // Offset pagination. See docs/adr/0004-offset-pagination-for-rankings.md.
  p: z.number().int().positive().default(1),
  ps: z.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

type Input = z.output<typeof inputSchema>;

const rankedEntitySchema = z
  .discriminatedUnion("type", [
    z.object({ type: z.literal("rollup"), rollup: z.string() }),
    z.object({
      type: z.literal("address"),
      address: z.string(),
      rollup: z
        .string()
        .nullable()
        .describe("The rollup label of the address. Null when it has none."),
    }),
  ])
  .describe("The ranked entity: a rollup or a sender address.");

const itemSchema = z.object({
  rank: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe(
      "The position by the metric, from the largest value. Null when the entity has no value for the metric."
    ),
  previousRank: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe("The rank in the previous window of the same length."),
  isNew: z
    .boolean()
    .describe(
      "True when the entity sent no blob transactions in the previous window."
    ),
  entity: rankedEntitySchema,
  metrics: rankingMetricsSchema,
  share: z
    .number()
    .nonnegative()
    .nullable()
    .describe(
      "The part of the network total of the metric that the entity has, from 0 to 1. See `isSharePartial`."
    ),
  series: z
    .array(z.number().nullable())
    .describe(
      "The value of the metric for each period of the window. A null value is a period with no fee data."
    ),
});

const outputSchema = z
  .object({
    window: z.object({
      granularity: z.enum(["hour", "day"]),
      start: z.date(),
      previousStart: z.date(),
      periodStarts: z.array(z.date()),
    }),
    totals: rankingMetricsSchema.describe(
      "The totals of all the blob transactions in the window."
    ),
    other: rankingMetricsSchema.describe(
      "The totals of the senders that have no rollup label."
    ),
    totalItems: z.number().int().nonnegative(),
    isSharePartial: z
      .boolean()
      .describe(
        "True when the network total of the metric is not available. Each share is then a part of the total of the entities that have a value, and not of the network total. For a rollup ranking, these entities are the rollups and the senders with no rollup label as one group. For a sender address ranking, they are all the sender addresses."
      ),
    items: z.array(itemSchema),
  })
  .transform(normalize);

type Output = z.input<typeof outputSchema>;

/**
 * Returns the series of each entity. A period with no row has the value 0,
 * because the entity had no transactions in it.
 */
function buildSeries(rows: SeriesRow[], windows: RankingWindows) {
  const valuesByEntity = new Map<string, Map<number, number | null>>();

  for (const row of rows) {
    const values = valuesByEntity.get(row.entity) ?? new Map();

    values.set(
      new Date(row.period_start).getTime(),
      row.value === null ? null : new Prisma.Decimal(row.value).toNumber()
    );
    valuesByEntity.set(row.entity, values);
  }

  return (entity: string) => {
    const values = valuesByEntity.get(entity);

    return windows.periodStarts.map((periodStart) => {
      const value = values?.get(periodStart.getTime());

      return value === undefined ? 0 : value;
    });
  };
}

const getRanking = cacheTRPCQuery(
  async ({
    ctx: { prisma, chain },
    input,
  }: {
    ctx: TRPCContext;
    input: Input;
  }): Promise<Output> => {
    const { entity, category, metric, timeFrame, p, ps } = input;
    const windows = getRankingWindows(timeFrame);

    const [{ rows, totalItems }, totals] = await Promise.all([
      findRankedRows(prisma, {
        entity,
        category,
        chain,
        metric,
        windows,
        take: ps,
        skip: (p - 1) * ps,
      }),
      findTotals(prisma, windows),
    ]);

    const seriesRows = rows.length
      ? await findSeriesRows(prisma, {
          entity,
          chain,
          metric,
          windows,
          ids: rows.map((row) => row.entity),
        })
      : [];
    const getSeries = buildSeries(seriesRows, windows);

    let total = getMetricValue(totals.network, metric);
    let isSharePartial = false;

    // The network total fee is not available when one entity has no
    // execution fee data. The shares then use the total of the entities
    // that have a total fee. When no entity has a total fee, there are no
    // shares. See docs/adr/0005-partial-fee-share-for-rankings.md.
    if (metric === "fees" && total === null) {
      total = await findKnownTotalFee(prisma, { entity, chain, windows });
      isSharePartial = true;
    }

    return {
      window: {
        granularity: windows.granularity,
        start: windows.start,
        previousStart: windows.previousStart,
        periodStarts: windows.periodStarts,
      },
      totals: serializeSums(totals.network),
      other: serializeSums(totals.other),
      totalItems,
      isSharePartial,
      items: rows.map((row) => ({
        rank: row.rank,
        previousRank: row.previous_rank,
        isNew: row.is_new,
        entity:
          entity === "rollup"
            ? { type: "rollup" as const, rollup: row.entity }
            : {
                type: "address" as const,
                address: row.entity,
                rollup: row.entity_rollup,
              },
        metrics: serializeSums(row),
        share: getShare(getMetricValue(row, metric), total),
        series: getSeries(row.entity),
      })),
    };
  },
  { queryName: "rankingsGet", ttl: CACHE_TTL_SECONDS }
);

export const get = publicProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/rankings/{entity}",
      tags: ["stats"],
      summary:
        "retrieves the rollups or the sender addresses in the order of a metric, for a rolling window.",
    },
  })
  .input(inputSchema)
  .output(outputSchema)
  .query(({ ctx, input }) => {
    // The check is here and not in the input schema, because the OpenAPI
    // generator accepts only a plain object schema.
    if (input.entity === "rollup" && input.category) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "The `category` input applies only to the `address` entity.",
      });
    }

    return getRanking({ ctx, input });
  });
