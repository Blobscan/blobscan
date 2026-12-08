import dayjs from "@blobscan/dayjs";
import type { BlobscanPrismaClient } from "@blobscan/db";
import { Prisma } from "@blobscan/db";
import { timeFrameSchema, z } from "@blobscan/zod";

import { getPeriodStart } from "../../time-frames";
import { getTimeFrameDays } from "../../time-frames";

export const rankedEntitySchema = z.enum(["rollup", "address"]);

export type RankedEntity = z.infer<typeof rankedEntitySchema>;

// The categories of the sender addresses: `rollup` has a rollup label and
// `other` has no rollup label.
export const rankedAddressCategorySchema = z.enum(["rollup", "other"]);

export type RankedAddressCategory = z.infer<typeof rankedAddressCategorySchema>;

export const rankingMetricSchema = z.enum([
  "blobs",
  "transactions",
  "fees",
  "usageSize",
]);

export type RankingMetric = z.infer<typeof rankingMetricSchema>;

export const rankingTimeFrameSchema = timeFrameSchema.extract([
  "1d",
  "7d",
  "30d",
]);

export type RankingTimeFrame = z.infer<typeof rankingTimeFrameSchema>;

export type RankingGranularity = "hour" | "day";

// Each blob has 131072 bytes and uses 131072 blob gas. The address metrics
// tables do not store the blob size, so the query calculates it.
const BLOB_SIZE = 131072;

/**
 * Returns the granularity of the rows that the time frame reads. `1d` reads
 * hourly rows. The other time frames read daily rows, so `30d` and its
 * previous window stay inside the 30-day retention of the hourly address
 * rows.
 */
export function getRankingGranularity(
  timeFrame: RankingTimeFrame
): RankingGranularity {
  return timeFrame === "1d" ? "hour" : "day";
}

export type RankingWindows = {
  granularity: RankingGranularity;
  /** The start of the first period of the previous window. */
  previousStart: Date;
  /** The start of the first period of the current window. */
  start: Date;
  /** The starts of all the periods of the current window. */
  periodStarts: Date[];
};

/**
 * Returns the current rolling window and the previous one. The current window
 * has the closed periods of the time frame and the current period, the same
 * as the address metrics. The previous window has the same number of closed
 * periods, immediately before the current window.
 */
export function getRankingWindows(
  timeFrame: RankingTimeFrame,
  now = dayjs()
): RankingWindows {
  const granularity = getRankingGranularity(timeFrame);
  const days = getTimeFrameDays(timeFrame);
  const currentPeriodStart = getPeriodStart(now, granularity);
  const start = currentPeriodStart.subtract(days, "day");
  const periods = granularity === "hour" ? days * 24 : days;
  const periodStarts = Array.from({ length: periods + 1 }, (_, i) =>
    start.add(i, granularity).toDate()
  );

  return {
    granularity,
    previousStart: start.subtract(days, "day").toDate(),
    start: start.toDate(),
    periodStarts,
  };
}

const NETWORK_TABLES = {
  hour: "hourly_metrics",
  day: "daily_metrics",
} satisfies Record<RankingGranularity, string>;

const ADDRESS_TABLES = {
  hour: "address_hourly_metrics",
  day: "address_daily_metrics",
} satisfies Record<RankingGranularity, string>;

/**
 * The SQL of the sum of a column that is NULL when one or more of its rows
 * are NULL. See docs/adr/0002-null-execution-fees-for-incomplete-periods.md.
 * `completeColumn` is the wei column that shows if a row is complete.
 */
function sumIfComplete(column: string, completeColumn = column) {
  return `CASE WHEN COUNT(${completeColumn}) = COUNT(*) THEN SUM(${column}) END`;
}

type EntitySource = {
  table: string;
  /** The column that identifies the ranked entity. */
  entityColumn: string;
  /** The prefix of the metric columns. */
  prefix: string;
  /** The SQL of the blob size of one row. */
  blobSize: string;
  /** The filter of the rows of ranked entities. */
  where: string;
  /** The filter of the groups of ranked entities. */
  having: string;
};

// The addresses that have a rollup label. The address metrics tables do not
// have the label.
const LABELLED_ADDRESSES_SQL =
  "SELECT a.address FROM address a WHERE a.rollup IS NOT NULL";

const ADDRESS_CATEGORY_WHERE = {
  rollup: `address IN (${LABELLED_ADDRESSES_SQL})`,
  other: `address NOT IN (${LABELLED_ADDRESSES_SQL})`,
} satisfies Record<RankedAddressCategory, string>;

function getEntitySource(
  entity: RankedEntity,
  granularity: RankingGranularity,
  category?: RankedAddressCategory
): EntitySource {
  if (entity === "rollup") {
    return {
      table: NETWORK_TABLES[granularity],
      entityColumn: "rollup::TEXT",
      prefix: "total",
      blobSize: "total_blob_size",
      where: "rollup IS NOT NULL",
      having: "SUM(total_transactions) > 0",
    };
  }

  // The sender address rankings use only the `sent_*` columns. An address
  // that only received transactions in the window is not a ranked entity.
  return {
    table: ADDRESS_TABLES[granularity],
    entityColumn: "address",
    prefix: "sent_total",
    blobSize: `sent_total_blobs::NUMERIC * ${BLOB_SIZE}`,
    where: category ? ADDRESS_CATEGORY_WHERE[category] : "TRUE",
    having: "SUM(sent_total_transactions) > 0",
  };
}

/**
 * Returns the SQL that sums the metrics of each ranked entity for the periods
 * in [`from`, `to`). `from` and `to` are SQL parameter references.
 */
function buildEntitySumsSql(
  source: EntitySource,
  from: string,
  to: string | null
) {
  const { prefix } = source;

  return `
    SELECT
      ${source.entityColumn} AS entity,
      COALESCE(SUM(${prefix}_blobs), 0)::NUMERIC AS blobs,
      COALESCE(SUM(${prefix}_transactions), 0)::NUMERIC AS transactions,
      COALESCE(SUM(${prefix}_blob_base_fee), 0)::NUMERIC AS blob_fee,
      ${sumIfComplete(
        `${prefix}_execution_base_fee`
      )}::NUMERIC AS execution_base_fee,
      ${sumIfComplete(`${prefix}_priority_fee`)}::NUMERIC AS priority_fee,
      SUM(${prefix}_blob_base_fee_usd) AS blob_fee_usd,
      ${sumIfComplete(
        `${prefix}_execution_base_fee_usd`,
        `${prefix}_execution_base_fee`
      )} AS execution_base_fee_usd,
      ${sumIfComplete(
        `${prefix}_priority_fee_usd`,
        `${prefix}_priority_fee`
      )} AS priority_fee_usd,
      COALESCE(SUM(${prefix}_blob_usage_size), 0)::NUMERIC AS usage_size,
      COALESCE(SUM(${source.blobSize}), 0)::NUMERIC AS blob_size
    FROM ${source.table}
    WHERE ${source.where}
      AND period_start >= ${from}
      ${to ? `AND period_start < ${to}` : ""}
    GROUP BY 1
    HAVING ${source.having}
  `;
}

/**
 * The SQL of the value that a ranking orders by, from the columns of
 * buildEntitySumsSql. The total fee is NULL when the execution fees are NULL.
 */
const METRIC_VALUE_SQL = {
  blobs: "blobs",
  transactions: "transactions",
  fees: "blob_fee + execution_base_fee + priority_fee",
  usageSize: "usage_size",
} satisfies Record<RankingMetric, string>;

// An entity with no value is not in the order, so it has no rank. The entity
// identifier makes the order of equal values stable between pages.
const RANK_SQL = `
  CASE WHEN value IS NOT NULL
    THEN ROW_NUMBER() OVER (ORDER BY value DESC NULLS LAST, entity ASC)
  END::INT
`;

export type EntitySums = {
  blobs: Prisma.Decimal;
  transactions: Prisma.Decimal;
  blob_fee: Prisma.Decimal;
  execution_base_fee: Prisma.Decimal | null;
  priority_fee: Prisma.Decimal | null;
  blob_fee_usd: number | null;
  execution_base_fee_usd: number | null;
  priority_fee_usd: number | null;
  usage_size: Prisma.Decimal;
  blob_size: Prisma.Decimal;
};

export type RankedRow = EntitySums & {
  entity: string;
  value: Prisma.Decimal | null;
  rank: number | null;
  previous_rank: number | null;
  is_new: boolean;
  entity_rollup: string | null;
  total_items: number;
};

/**
 * Returns one page of the ranking. The query ranks all the entities of the
 * current window and of the previous window, and then joins the two results.
 */
export function findRankedRows(
  prisma: BlobscanPrismaClient,
  {
    entity,
    category,
    metric,
    sort,
    windows,
    take,
    skip,
  }: {
    entity: RankedEntity;
    /** Only for the sender addresses. Not set gives all the senders. */
    category?: RankedAddressCategory;
    metric: RankingMetric;
    sort: "asc" | "desc";
    windows: RankingWindows;
    take: number;
    skip: number;
  }
) {
  const source = getEntitySource(entity, windows.granularity, category);
  const value = METRIC_VALUE_SQL[metric];
  // The sort applies only to the entities that have a rank. An entity with
  // no rank is always at the end, in the order of the entity identifier.
  const order = sort === "asc" ? "DESC" : "ASC";
  const isAddress = entity === "address";

  return prisma.$queryRawUnsafe<RankedRow[]>(
    `WITH current_sums AS (${buildEntitySumsSql(source, "$1", null)}),
    previous_sums AS (${buildEntitySumsSql(source, "$2", "$1")}),
    current_values AS (SELECT *, (${value}) AS value FROM current_sums),
    previous_values AS (
      SELECT entity, (${value}) AS value FROM previous_sums
    ),
    current_ranks AS (
      SELECT *,
        ${RANK_SQL} AS rank,
        ROW_NUMBER() OVER (ORDER BY value DESC NULLS LAST, entity ASC) AS position
      FROM current_values
    ),
    previous_ranks AS (
      SELECT entity, ${RANK_SQL} AS rank FROM previous_values
    )
    SELECT
      c.*,
      p.rank AS previous_rank,
      (p.entity IS NULL) AS is_new,
      ${isAddress ? "a.rollup::TEXT" : "NULL"} AS entity_rollup,
      (COUNT(*) OVER ())::INT AS total_items
    FROM current_ranks c
      LEFT JOIN previous_ranks p ON p.entity = c.entity
      ${isAddress ? "LEFT JOIN address a ON a.address = c.entity" : ""}
    ORDER BY
      (c.rank IS NULL) ASC,
      CASE WHEN c.rank IS NOT NULL THEN c.position END ${order},
      c.entity ASC
    LIMIT $3 OFFSET $4`,
    windows.start,
    windows.previousStart,
    take,
    skip
  );
}

export type SeriesRow = {
  entity: string;
  period_start: Date;
  value: Prisma.Decimal | null;
};

/**
 * Returns the value of the metric for each period of the current window, for
 * the given entities. A period with no row is not in the result.
 */
export function findSeriesRows(
  prisma: BlobscanPrismaClient,
  {
    entity,
    metric,
    windows,
    entities,
  }: {
    entity: RankedEntity;
    metric: RankingMetric;
    windows: RankingWindows;
    entities: string[];
  }
) {
  const source = getEntitySource(entity, windows.granularity);
  const { prefix } = source;
  const value = {
    blobs: `${prefix}_blobs`,
    transactions: `${prefix}_transactions`,
    fees: `${prefix}_blob_base_fee + ${prefix}_execution_base_fee + ${prefix}_priority_fee`,
    usageSize: `${prefix}_blob_usage_size`,
  }[metric];

  return prisma.$queryRawUnsafe<SeriesRow[]>(
    `SELECT
      ${source.entityColumn} AS entity,
      period_start,
      (${value})::NUMERIC AS value
    FROM ${source.table}
    WHERE ${source.where}
      AND period_start >= $1
      AND ${source.entityColumn} = ANY($2::TEXT[])`,
    windows.start,
    entities
  );
}

export type TotalsRow = EntitySums & {
  /**
   * The category. It is null for the network totals. The name is `entity`
   * because buildEntitySumsSql gives this name to the column of the group.
   */
  entity: string | null;
};

/**
 * Returns the totals of the current window for the network (category NULL)
 * and for the senders that have no rollup label (category `other`).
 */
export function findTotalsRows(
  prisma: BlobscanPrismaClient,
  windows: RankingWindows
) {
  const source: EntitySource = {
    table: NETWORK_TABLES[windows.granularity],
    entityColumn: "category::TEXT",
    prefix: "total",
    blobSize: "total_blob_size",
    where: "rollup IS NULL AND (category IS NULL OR category = 'other')",
    having: "TRUE",
  };

  return prisma.$queryRawUnsafe<TotalsRow[]>(
    buildEntitySumsSql(source, "$1", null),
    windows.start
  );
}

/** Returns the total fee in wei, or null when the execution fees are null. */
export function getTotalFee(sums: EntitySums) {
  if (sums.execution_base_fee === null || sums.priority_fee === null) {
    return null;
  }

  return sums.blob_fee.add(sums.execution_base_fee).add(sums.priority_fee);
}

/** Returns the total fee in USD, or null when one of its parts is null. */
export function getTotalFeeUsd(sums: EntitySums) {
  const parts = [
    sums.blob_fee_usd,
    sums.execution_base_fee_usd,
    sums.priority_fee_usd,
  ];

  return parts.some((part) => part === null)
    ? null
    : parts.reduce<number>((acc, part) => acc + (part ?? 0), 0);
}

export function getMetricValue(sums: EntitySums, metric: RankingMetric) {
  switch (metric) {
    case "blobs":
      return sums.blobs;
    case "transactions":
      return sums.transactions;
    case "fees":
      return getTotalFee(sums);
    case "usageSize":
      return sums.usage_size;
  }
}

function decimalToBigInt(value: Prisma.Decimal) {
  return BigInt(new Prisma.Decimal(value).toFixed(0));
}

function nullableDecimalToBigInt(value: Prisma.Decimal | null) {
  return value === null ? null : decimalToBigInt(value);
}

export const rankingMetricsSchema = z.object({
  totalBlobs: z.number().int().nonnegative(),
  totalTransactions: z.number().int().nonnegative(),
  totalBlobBaseFee: z.bigint().nonnegative().describe("The blob fee, in wei."),
  totalExecutionBaseFee: z
    .bigint()
    .nonnegative()
    .nullable()
    .describe("Null when one or more transactions have no execution fee data."),
  totalPriorityFee: z.bigint().nonnegative().nullable(),
  totalFee: z
    .bigint()
    .nonnegative()
    .nullable()
    .describe(
      "The blob fee, the execution base fee and the priority fee together, in wei. Null when the execution fees are null."
    ),
  totalBlobBaseFeeUsd: z.number().nonnegative().nullable(),
  totalFeeUsd: z.number().nonnegative().nullable(),
  totalBlobUsageSize: z.bigint().nonnegative(),
  totalBlobSize: z.bigint().nonnegative(),
});

export type RankingMetrics = z.infer<typeof rankingMetricsSchema>;

export function serializeSums(sums: EntitySums): RankingMetrics {
  return {
    totalBlobs: new Prisma.Decimal(sums.blobs).toNumber(),
    totalTransactions: new Prisma.Decimal(sums.transactions).toNumber(),
    totalBlobBaseFee: decimalToBigInt(sums.blob_fee),
    totalExecutionBaseFee: nullableDecimalToBigInt(sums.execution_base_fee),
    totalPriorityFee: nullableDecimalToBigInt(sums.priority_fee),
    totalFee: nullableDecimalToBigInt(getTotalFee(sums)),
    totalBlobBaseFeeUsd: sums.blob_fee_usd,
    totalFeeUsd: getTotalFeeUsd(sums),
    totalBlobUsageSize: decimalToBigInt(sums.usage_size),
    totalBlobSize: decimalToBigInt(sums.blob_size),
  };
}

export const EMPTY_SUMS: EntitySums = {
  blobs: new Prisma.Decimal(0),
  transactions: new Prisma.Decimal(0),
  blob_fee: new Prisma.Decimal(0),
  execution_base_fee: new Prisma.Decimal(0),
  priority_fee: new Prisma.Decimal(0),
  blob_fee_usd: 0,
  execution_base_fee_usd: 0,
  priority_fee_usd: 0,
  usage_size: new Prisma.Decimal(0),
  blob_size: new Prisma.Decimal(0),
};

/**
 * Returns the part of the total that the value is, from 0 to 1. Returns null
 * when the value or the total is not known, or when the total is zero.
 */
export function getShare(
  value: Prisma.Decimal | null,
  total: Prisma.Decimal | null
) {
  if (value === null || total === null) {
    return null;
  }

  const totalDecimal = new Prisma.Decimal(total);

  return totalDecimal.isZero()
    ? null
    : new Prisma.Decimal(value).div(totalDecimal).toNumber();
}
