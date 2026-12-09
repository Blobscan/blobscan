import type { Chain } from "@blobscan/chains";
import dayjs from "@blobscan/dayjs";
import type { BlobscanPrismaClient } from "@blobscan/db";
import { Prisma } from "@blobscan/db";
import { z } from "@blobscan/zod";
import type {
  RankedEntityType,
  RankingCategory,
  RankingMetric,
  RankingTimeFrame,
} from "@blobscan/zod";

import { getPeriodStart } from "../../time-frames";
import { getTimeFrameDays } from "../../time-frames";

export type RankingGranularity = "hour" | "day";

/**
 * Returns the size of one blob in bytes, from the blob parameters of the
 * latest fork of the chain. The address metrics tables do not store the blob
 * size, so the query calculates it from the number of blobs.
 */
function getBlobSize(chain: Chain) {
  const { bytesPerFieldElement, fieldElementsPerBlob } =
    chain.latestFork.blobParams;

  return bytesPerFieldElement * fieldElementsPerBlob;
}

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

/** The rows that a sums query reads, and the groups that it makes. */
type SumsSource = {
  table: string;
  /**
   * The SQL of the key of a group: the identifier of a ranked entity, or a
   * category for the totals.
   */
  groupKey: string;
  /** The prefix of the metric columns. */
  prefix: string;
  /** The SQL of the blob size of one row. */
  blobSize: string;
  /** The filter of the rows. */
  where: string;
  /** The filter of the groups. Not set keeps all the groups. */
  having?: string;
};

// The addresses that have a rollup label. The address metrics tables do not
// have the label.
const LABELLED_ADDRESSES_SQL =
  "SELECT a.address FROM address a WHERE a.rollup IS NOT NULL";

const ADDRESS_CATEGORY_WHERE = {
  rollup: `address IN (${LABELLED_ADDRESSES_SQL})`,
  other: `address NOT IN (${LABELLED_ADDRESSES_SQL})`,
} satisfies Record<RankingCategory, string>;

/** The ranked entities of a ranking, and the chain that has their rows. */
type RankedEntities = {
  entity: RankedEntityType;
  /** Only for the sender addresses. Not set gives all the senders. */
  category?: RankingCategory;
  chain: Chain;
};

function getEntitySource(
  { entity, category, chain }: RankedEntities,
  granularity: RankingGranularity
): SumsSource {
  if (entity === "rollup") {
    return {
      table: NETWORK_TABLES[granularity],
      groupKey: "rollup::TEXT",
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
    groupKey: "address",
    prefix: "sent_total",
    blobSize: `sent_total_blobs::NUMERIC * ${getBlobSize(chain)}`,
    where: category ? ADDRESS_CATEGORY_WHERE[category] : "TRUE",
    having: "SUM(sent_total_transactions) > 0",
  };
}

/**
 * Returns the SQL that sums the metrics of each group of the source for the
 * periods in [`from`, `to`). `from` and `to` are SQL parameter references.
 * The column `entity` has the key of the group.
 */
function buildSumsSql(source: SumsSource, from: string, to: string | null) {
  const { prefix } = source;

  return `
    SELECT
      ${source.groupKey} AS entity,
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
    ${source.having ? `HAVING ${source.having}` : ""}
  `;
}

// An entity with no value has no rank, and it is at the end of the ranking.
// The entity identifier makes the order of equal values stable between
// pages.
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

/** Returns the total fee in wei, or null when the execution fees are null. */
export function getTotalFee(sums: EntitySums) {
  if (sums.execution_base_fee === null || sums.priority_fee === null) {
    return null;
  }

  return sums.blob_fee.add(sums.execution_base_fee).add(sums.priority_fee);
}

type MetricDefinition = {
  /**
   * The SQL of the value that a ranking orders by, from the columns of
   * buildSumsSql.
   */
  sumsValueSql: string;
  /** Returns the SQL of the value of one metrics row, for the series. */
  getRowValueSql: (prefix: string) => string;
  /** Returns the value from the sums of an entity. */
  getValue: (sums: EntitySums) => Prisma.Decimal | null;
};

// All that depends on the metric is here. The total fee is NULL when the
// execution fees are NULL.
const METRIC_DEFINITIONS = {
  blobs: {
    sumsValueSql: "blobs",
    getRowValueSql: (prefix) => `${prefix}_blobs`,
    getValue: (sums) => sums.blobs,
  },
  transactions: {
    sumsValueSql: "transactions",
    getRowValueSql: (prefix) => `${prefix}_transactions`,
    getValue: (sums) => sums.transactions,
  },
  fees: {
    sumsValueSql: "blob_fee + execution_base_fee + priority_fee",
    getRowValueSql: (prefix) =>
      `${prefix}_blob_base_fee + ${prefix}_execution_base_fee + ${prefix}_priority_fee`,
    getValue: getTotalFee,
  },
  usageSize: {
    sumsValueSql: "usage_size",
    getRowValueSql: (prefix) => `${prefix}_blob_usage_size`,
    getValue: (sums) => sums.usage_size,
  },
} satisfies Record<RankingMetric, MetricDefinition>;

export function getMetricValue(sums: EntitySums, metric: RankingMetric) {
  return METRIC_DEFINITIONS[metric].getValue(sums);
}

export type RankedRow = EntitySums & {
  entity: string;
  value: Prisma.Decimal | null;
  rank: number | null;
  previous_rank: number | null;
  is_new: boolean;
  /** The rollup label of a sender address. */
  entity_rollup: string | null;
};

/**
 * Returns one page of the ranking, from the largest value, and the number of
 * all the entities of the ranking. The query ranks all the entities of the
 * current window and of the previous window, and then joins the two results.
 */
export async function findRankedRows(
  prisma: BlobscanPrismaClient,
  {
    metric,
    windows,
    take,
    skip,
    ...entities
  }: RankedEntities & {
    metric: RankingMetric;
    windows: RankingWindows;
    take: number;
    skip: number;
  }
): Promise<{ rows: RankedRow[]; totalItems: number }> {
  const source = getEntitySource(entities, windows.granularity);
  const value = METRIC_DEFINITIONS[metric].sumsValueSql;
  const isAddress = entities.entity === "address";

  // The count is the left side of the join, so the result always has a row
  // with the count. A page after the last one gives one row with no entity.
  const rows = await prisma.$queryRawUnsafe<
    ((RankedRow | { [K in keyof RankedRow]: null }) & { total_items: number })[]
  >(
    `WITH current_sums AS (${buildSumsSql(source, "$1", null)}),
    previous_sums AS (${buildSumsSql(source, "$2", "$1")}),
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
    ),
    page AS (
      SELECT
        c.*,
        p.rank AS previous_rank,
        (p.entity IS NULL) AS is_new,
        ${isAddress ? "a.rollup::TEXT" : "NULL"} AS entity_rollup
      FROM current_ranks c
        LEFT JOIN previous_ranks p ON p.entity = c.entity
        ${isAddress ? "LEFT JOIN address a ON a.address = c.entity" : ""}
      ORDER BY c.position ASC
      LIMIT $3 OFFSET $4
    )
    SELECT page.*, counts.total_items
    FROM (SELECT COUNT(*)::INT AS total_items FROM current_ranks) counts
      LEFT JOIN page ON TRUE
    ORDER BY page.position ASC`,
    windows.start,
    windows.previousStart,
    take,
    skip
  );

  return {
    rows: rows.filter(
      (row): row is RankedRow & { total_items: number } => row.entity !== null
    ),
    totalItems: rows[0]?.total_items ?? 0,
  };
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
    metric,
    windows,
    ids,
    ...entities
  }: Omit<RankedEntities, "category"> & {
    metric: RankingMetric;
    windows: RankingWindows;
    /** The identifiers of the entities. */
    ids: string[];
  }
) {
  const source = getEntitySource(entities, windows.granularity);
  const value = METRIC_DEFINITIONS[metric].getRowValueSql(source.prefix);

  return prisma.$queryRawUnsafe<SeriesRow[]>(
    `SELECT
      ${source.groupKey} AS entity,
      period_start,
      (${value})::NUMERIC AS value
    FROM ${source.table}
    WHERE ${source.where}
      AND period_start >= $1
      AND ${source.groupKey} = ANY($2::TEXT[])`,
    windows.start,
    ids
  );
}

export type RankingTotals = {
  /** The totals of all the blob transactions. */
  network: EntitySums;
  /** The totals of the senders that have no rollup label. */
  other: EntitySums;
};

/**
 * Returns the totals of the current window for the network and for the
 * senders that have no rollup label. A total with no rows has only zeros.
 */
export async function findTotals(
  prisma: BlobscanPrismaClient,
  windows: RankingWindows
): Promise<RankingTotals> {
  // The key of a group is the category. It is NULL for the network totals.
  const source: SumsSource = {
    table: NETWORK_TABLES[windows.granularity],
    groupKey: "category::TEXT",
    prefix: "total",
    blobSize: "total_blob_size",
    where: "rollup IS NULL AND (category IS NULL OR category = 'other')",
  };

  const rows = await prisma.$queryRawUnsafe<
    (EntitySums & { entity: string | null })[]
  >(buildSumsSql(source, "$1", null), windows.start);

  return {
    network: rows.find((row) => row.entity === null) ?? EMPTY_SUMS,
    other: rows.find((row) => row.entity === "other") ?? EMPTY_SUMS,
  };
}

/**
 * Returns the sum of the total fees of the entities that have a total fee.
 * Returns null when none of them has a total fee.
 *
 * It is the total of a fee share when the network total fee is not
 * available: one entity with no execution fee data makes the network total
 * fee NULL (ADR 0002), but the other entities still have a total fee. See
 * docs/adr/0005-partial-fee-share-for-rankings.md.
 *
 * For the rollups, the entities are the rollups and the senders with no
 * rollup label as one group. For the sender addresses, the entities are all
 * the senders, also when the ranking has only one category. Thus the total
 * always includes each ranked entity that has a total fee, and a share is
 * not more than 1.
 */
export async function findKnownTotalFee(
  prisma: BlobscanPrismaClient,
  {
    windows,
    ...entities
  }: Omit<RankedEntities, "category"> & { windows: RankingWindows }
) {
  const source: SumsSource =
    entities.entity === "address"
      ? getEntitySource(entities, windows.granularity)
      : {
          table: NETWORK_TABLES[windows.granularity],
          groupKey: "COALESCE(rollup::TEXT, 'other')",
          prefix: "total",
          blobSize: "total_blob_size",
          where: "(rollup IS NOT NULL OR category = 'other')",
        };

  const [row] = await prisma.$queryRawUnsafe<
    { value: Prisma.Decimal | null }[]
  >(
    `SELECT SUM(${METRIC_DEFINITIONS.fees.sumsValueSql})::NUMERIC AS value
    FROM (${buildSumsSql(source, "$1", null)}) sums`,
    windows.start
  );

  return row?.value ?? null;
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

const EMPTY_SUMS: EntitySums = {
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
