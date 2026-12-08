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
import { sortSchema } from "../../middlewares/withFilters";
import { publicProcedure } from "../../procedures";
import { cacheTRPCQuery, normalize } from "../../utils";
import type { EntitySums, RankingWindows, SeriesRow } from "./helpers";
import {
  EMPTY_SUMS,
  findRankedRows,
  findKnownTotalFee,
  findSeriesRows,
  findTotalsRows,
  getMetricValue,
  getRankingWindows,
  getShare,
  rankingMetricsSchema,
  serializeSums,
} from "./helpers";

// Dagster updates the metrics every 10 minutes. The cache keeps a result for
// the same time.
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
  sort: sortSchema.default("desc"),
  // Offset pagination. See docs/adr/0004-offset-pagination-for-rankings.md.
  p: z.number().int().positive().default(1),
  ps: z.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

type Input = z.output<typeof inputSchema>;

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
    .describe("True when the entity has no activity in the previous window."),
  rollup: z
    .string()
    .nullable()
    .describe("The rollup, or the rollup label of the address."),
  address: z.string().nullable(),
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
        "True when the network total of the metric is not available. Each share is then a part of the total of the entities that have a value, and not of the network total."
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
    ctx: { prisma },
    input,
  }: {
    ctx: TRPCContext;
    input: Input;
  }): Promise<Output> => {
    const { entity, category, metric, timeFrame, sort, p, ps } = input;
    const windows = getRankingWindows(timeFrame);

    const [rows, totalsRows] = await Promise.all([
      findRankedRows(prisma, {
        entity,
        category,
        metric,
        sort,
        windows,
        take: ps,
        skip: (p - 1) * ps,
      }),
      findTotalsRows(prisma, windows),
    ]);

    const seriesRows = rows.length
      ? await findSeriesRows(prisma, {
          entity,
          metric,
          windows,
          entities: rows.map((row) => row.entity),
        })
      : [];
    const getSeries = buildSeries(seriesRows, windows);

    const totals: EntitySums =
      totalsRows.find((row) => row.entity === null) ?? EMPTY_SUMS;
    const other: EntitySums =
      totalsRows.find((row) => row.entity === "other") ?? EMPTY_SUMS;
    let total = getMetricValue(totals, metric);
    let isSharePartial = false;

    // The network total fee is not available when one entity has no
    // execution fee data. The shares then use the total of the entities
    // that have a total fee.
    if (metric === "fees" && total === null) {
      total = await findKnownTotalFee(prisma, windows);
      isSharePartial = total !== null;
    }

    // The first row has the count. A page after the last one has no rows, so
    // the count comes from one more query.
    let totalItems = rows[0]?.total_items;

    if (totalItems === undefined) {
      const [firstRow] =
        p === 1
          ? []
          : await findRankedRows(prisma, {
              entity,
              category,
              metric,
              sort,
              windows,
              take: 1,
              skip: 0,
            });

      totalItems = firstRow?.total_items ?? 0;
    }

    return {
      window: {
        granularity: windows.granularity,
        start: windows.start,
        previousStart: windows.previousStart,
        periodStarts: windows.periodStarts,
      },
      totals: serializeSums(totals),
      other: serializeSums(other),
      totalItems,
      isSharePartial,
      items: rows.map((row) => ({
        rank: row.rank,
        previousRank: row.previous_rank,
        isNew: row.is_new,
        rollup: entity === "rollup" ? row.entity : row.entity_rollup,
        address: entity === "address" ? row.entity : null,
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
