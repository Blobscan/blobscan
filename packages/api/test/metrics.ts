import fs from "fs";
import path from "path";

import type { BlobscanPrismaClient } from "@blobscan/db";

// The Dagster pipeline populates the metrics tables in production. These
// queries follow the same logic as the Dagster aggregation SQL
// (apps/dagster/src/analytics/defs/sql), but they aggregate the data directly
// by hour, day, week, month or year. Tests use them to fill the metrics tables from the
// fixtures data. {{trunc}} is the period of the table {{table}}.

const MAX_DATE = "9999-12-31T00:00:00.000Z";

const AGGREGATE_TX_METRICS_SQL = `
WITH base AS (
  SELECT
    DATE_TRUNC('{{trunc}}', tx.block_timestamp) AS period_start,
    CASE WHEN f.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END AS category,
    f.rollup,
    tx.block_number,
    tx.block_timestamp,
    tx.hash,
    b.blob_gas_price,
    tx.blob_gas_used,
    tx.blob_as_calldata_gas_used,
    tx.max_fee_per_blob_gas,
    (tx.blob_gas_used * b.blob_gas_price)                    AS blob_base_fee,
    (tx.blob_gas_used * tx.max_fee_per_blob_gas)             AS blob_max_fee,
    (tx.blob_as_calldata_gas_used * tx.gas_price)            AS blob_as_calldata_fee,
    (tx.blob_as_calldata_gas_used * tx.max_fee_per_blob_gas) AS blob_as_calldata_max_fee,
    (tx.blob_gas_used * b.blob_gas_price * p.price * 1e-18)             AS blob_base_fee_usd,
    (tx.blob_as_calldata_gas_used * tx.gas_price * p.price * 1e-18)     AS blob_as_calldata_fee_usd,
    (tx.blob_gas_used * tx.max_fee_per_blob_gas * p.price * 1e-18)      AS blob_max_fee_usd,
    (
      tx.gas_used IS NOT NULL
      AND tx.effective_gas_price IS NOT NULL
      AND b.base_fee_per_gas IS NOT NULL
    )                                                                   AS has_execution_fee_data,
    fee.execution_base_fee,
    fee.priority_fee,
    (fee.execution_base_fee * p.price * 1e-18)                          AS execution_base_fee_usd,
    (fee.priority_fee * p.price * 1e-18)                                AS priority_fee_usd
  FROM transaction tx
    JOIN block b ON b.hash = tx.block_hash
    JOIN address f ON f.address = tx.from_id
    LEFT JOIN eth_usd_price p ON p.timestamp = DATE_TRUNC('minute', tx.block_timestamp)
    -- The execution fees of the transaction, in wei. They are NULL when the
    -- transaction or its block has no execution fee data.
    CROSS JOIN LATERAL (
      SELECT
        tx.gas_used * b.base_fee_per_gas                            AS execution_base_fee,
        tx.gas_used * (tx.effective_gas_price - b.base_fee_per_gas) AS priority_fee
    ) fee
  WHERE tx.block_timestamp < $1::timestamp
    AND NOT EXISTS (
      SELECT 1 FROM transaction_fork tx_f
      WHERE tx_f.block_hash = tx.block_hash AND tx_f.hash = tx.hash
    )
),
block_metric AS (
  SELECT
    period_start,
    SUM(blob_gas_price)::DECIMAL AS total_blob_gas_price,
    COUNT(*)::INT AS total_blocks,
    MAX(blob_gas_price)::DECIMAL AS max_blob_gas_price,
    MIN(blob_gas_price)::DECIMAL AS min_blob_gas_price,
    (ARRAY_AGG(block_timestamp ORDER BY blob_gas_price DESC, block_timestamp ASC))[1] AS max_blob_gas_price_at,
    (ARRAY_AGG(block_timestamp ORDER BY blob_gas_price ASC, block_timestamp ASC))[1] AS min_blob_gas_price_at
  FROM (
    SELECT DISTINCT ON (block_number) period_start, block_number, block_timestamp, blob_gas_price
    FROM base
  ) deduped_blocks
  GROUP BY period_start
)
INSERT INTO {{table}} (
  period_start,
  category,
  rollup,
  total_blob_gas_price,
  total_blocks,
  max_blob_gas_price,
  min_blob_gas_price,
  max_blob_gas_price_at,
  min_blob_gas_price_at,
  total_blob_gas_limit,
  total_blob_gas_target,
  total_chain_blocks,
  total_transactions,
  total_blob_gas_used,
  total_blob_as_calldata_gas_used,
  total_blob_base_fee,
  total_blob_max_fee,
  total_blob_as_calldata_fee,
  total_blob_as_calldata_max_fee,
  total_max_blob_gas_fee,
  total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd,
  total_usd_priced_transactions,
  total_execution_base_fee,
  total_priority_fee,
  total_execution_base_fee_usd,
  total_priority_fee_usd
)
SELECT
  base.period_start,
  category,
  rollup,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blob_gas_price), 0)
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blocks), 0)
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(max_blob_gas_price)
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(min_blob_gas_price)
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(max_blob_gas_price_at)
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(min_blob_gas_price_at)
  END,
  -- A simple blob gas limit and target for the tests: 6 and 3 blobs for each
  -- block. Dagster uses the forks of the chain and all the blocks of the
  -- period. Here, the blocks of the period are the blocks with blobs.
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blocks), 0) * 6 * 131072
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blocks), 0) * 3 * 131072
  END,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blocks), 0)
  END,
  COUNT(hash)::INT,
  COALESCE(SUM(blob_gas_used)::DECIMAL, 0),
  COALESCE(SUM(blob_as_calldata_gas_used)::DECIMAL, 0),
  COALESCE(SUM(blob_base_fee)::DECIMAL, 0),
  COALESCE(SUM(blob_max_fee)::DECIMAL, 0),
  COALESCE(SUM(blob_as_calldata_fee)::DECIMAL, 0),
  COALESCE(SUM(blob_as_calldata_max_fee)::DECIMAL, 0),
  COALESCE(SUM(max_fee_per_blob_gas)::DECIMAL, 0),
  SUM(blob_base_fee_usd),
  SUM(blob_as_calldata_fee_usd),
  SUM(blob_max_fee_usd),
  COUNT(blob_base_fee_usd)::INT,
  CASE WHEN BOOL_AND(has_execution_fee_data)
    THEN COALESCE(SUM(execution_base_fee)::DECIMAL, 0)
  END,
  CASE WHEN BOOL_AND(has_execution_fee_data)
    THEN COALESCE(SUM(priority_fee)::DECIMAL, 0)
  END,
  CASE WHEN BOOL_AND(has_execution_fee_data) THEN SUM(execution_base_fee_usd) END,
  CASE WHEN BOOL_AND(has_execution_fee_data) THEN SUM(priority_fee_usd) END
FROM base JOIN block_metric ON base.period_start = block_metric.period_start
GROUP BY GROUPING SETS (
  (base.period_start, category),
  (base.period_start, rollup),
  (base.period_start)
)
HAVING NOT (GROUPING(rollup) = 0 AND rollup IS NULL)
`;

const AGGREGATE_BLOB_METRICS_SQL = `
WITH base AS (
  SELECT
    DATE_TRUNC('{{trunc}}', bl_tx.block_timestamp) AS period_start,
    CASE WHEN f.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END AS category,
    f.rollup,
    bl_tx.blob_hash,
    bl_tx.block_number,
    b.first_block_number,
    b.size,
    b.usage_size
  FROM blob b
    JOIN blobs_on_transactions bl_tx ON bl_tx.blob_hash = b.versioned_hash
    JOIN transaction tx ON tx.hash = bl_tx.tx_hash
    JOIN address f ON f.address = tx.from_id
  WHERE bl_tx.block_timestamp < $1::timestamp
    AND NOT EXISTS (
      SELECT 1 FROM transaction_fork tx_f
      WHERE tx_f.block_hash = bl_tx.block_hash AND tx_f.hash = bl_tx.tx_hash
    )
)
INSERT INTO {{table}} (
  period_start,
  category,
  rollup,
  total_blobs,
  total_unique_blobs,
  total_blob_size,
  total_blob_usage_size,
  total_blobs_usage_0_25,
  total_blobs_usage_25_50,
  total_blobs_usage_50_75,
  total_blobs_usage_75_100
)
SELECT
  period_start,
  category,
  rollup,
  COUNT(blob_hash)::INT,
  COUNT(DISTINCT CASE WHEN first_block_number = block_number THEN blob_hash END),
  COALESCE(SUM(size), 0),
  COALESCE(SUM(usage_size), 0),
  COUNT(blob_hash) FILTER (WHERE usage_size * 4 < size)::INT,
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 >= size AND usage_size * 4 < size * 2
  )::INT,
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 >= size * 2 AND usage_size * 4 < size * 3
  )::INT,
  COUNT(blob_hash) FILTER (WHERE usage_size * 4 >= size * 3)::INT
FROM base
GROUP BY GROUPING SETS (
  (period_start, category),
  (period_start, rollup),
  (period_start)
)
HAVING NOT (GROUPING(rollup) = 0 AND rollup IS NULL)
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_blobs = EXCLUDED.total_blobs,
  total_unique_blobs = EXCLUDED.total_unique_blobs,
  total_blob_size = EXCLUDED.total_blob_size,
  total_blob_usage_size = EXCLUDED.total_blob_usage_size,
  total_blobs_usage_0_25 = EXCLUDED.total_blobs_usage_0_25,
  total_blobs_usage_25_50 = EXCLUDED.total_blobs_usage_25_50,
  total_blobs_usage_50_75 = EXCLUDED.total_blobs_usage_50_75,
  total_blobs_usage_75_100 = EXCLUDED.total_blobs_usage_75_100
`;

const AGGREGATE_ETH_PRICE_METRICS_SQL = `
INSERT INTO {{table}} (
  period_start,
  category,
  rollup,
  total_eth_price,
  total_eth_price_count,
  max_eth_price,
  min_eth_price,
  max_eth_price_at,
  min_eth_price_at
)
SELECT
  DATE_TRUNC('{{trunc}}', p.timestamp),
  NULL::category,
  NULL::rollup,
  SUM(p.price)::DOUBLE PRECISION,
  COUNT(*)::INT,
  MAX(p.price)::DOUBLE PRECISION,
  MIN(p.price)::DOUBLE PRECISION,
  (ARRAY_AGG(p.timestamp ORDER BY p.price DESC, p.timestamp ASC))[1],
  (ARRAY_AGG(p.timestamp ORDER BY p.price ASC, p.timestamp ASC))[1]
FROM eth_usd_price p
WHERE p.timestamp < $1::timestamp
GROUP BY DATE_TRUNC('{{trunc}}', p.timestamp)
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_eth_price = EXCLUDED.total_eth_price,
  total_eth_price_count = EXCLUDED.total_eth_price_count,
  max_eth_price = EXCLUDED.max_eth_price,
  min_eth_price = EXCLUDED.min_eth_price,
  max_eth_price_at = EXCLUDED.max_eth_price_at,
  min_eth_price_at = EXCLUDED.min_eth_price_at
`;

const AGGREGATE_ALL_TIME_METRICS_SQL = `
INSERT INTO all_time_metrics (
  category,
  rollup,
  total_blob_base_fee,
  total_blob_gas_price,
  total_blocks,
  max_blob_gas_price,
  min_blob_gas_price,
  total_eth_price,
  total_eth_price_count,
  max_eth_price,
  min_eth_price,
  max_blob_gas_price_at,
  min_blob_gas_price_at,
  max_eth_price_at,
  min_eth_price_at,
  total_blob_as_calldata_fee,
  total_blob_as_calldata_gas_used,
  total_blob_as_calldata_max_fee,
  total_blob_gas_used,
  total_blob_max_fee,
  total_blobs,
  total_blob_size,
  total_blob_usage_size,
  total_transactions,
  total_unique_blobs,
  total_max_blob_gas_fee,
  total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd,
  total_usd_priced_transactions,
  total_blob_gas_limit,
  total_blob_gas_target,
  total_chain_blocks,
  total_blobs_usage_0_25,
  total_blobs_usage_25_50,
  total_blobs_usage_50_75,
  total_blobs_usage_75_100,
  total_execution_base_fee,
  total_priority_fee,
  total_execution_base_fee_usd,
  total_priority_fee_usd
)
SELECT
  category,
  rollup,
  SUM(total_blob_base_fee),
  SUM(total_blob_gas_price),
  SUM(total_blocks),
  MAX(max_blob_gas_price),
  MIN(min_blob_gas_price),
  SUM(total_eth_price),
  SUM(total_eth_price_count),
  MAX(max_eth_price),
  MIN(min_eth_price),
  (ARRAY_AGG(max_blob_gas_price_at ORDER BY max_blob_gas_price DESC NULLS LAST, max_blob_gas_price_at ASC NULLS FIRST))[1],
  (ARRAY_AGG(min_blob_gas_price_at ORDER BY min_blob_gas_price ASC NULLS LAST, min_blob_gas_price_at ASC NULLS FIRST))[1],
  (ARRAY_AGG(max_eth_price_at ORDER BY max_eth_price DESC NULLS LAST, max_eth_price_at ASC NULLS FIRST))[1],
  (ARRAY_AGG(min_eth_price_at ORDER BY min_eth_price ASC NULLS LAST, min_eth_price_at ASC NULLS FIRST))[1],
  SUM(total_blob_as_calldata_fee),
  SUM(total_blob_as_calldata_gas_used),
  SUM(total_blob_as_calldata_max_fee),
  SUM(total_blob_gas_used),
  SUM(total_blob_max_fee),
  SUM(total_blobs),
  SUM(total_blob_size),
  SUM(total_blob_usage_size),
  SUM(total_transactions),
  SUM(total_unique_blobs),
  SUM(total_max_blob_gas_fee),
  SUM(total_blob_base_fee_usd),
  SUM(total_blob_as_calldata_fee_usd),
  SUM(total_blob_max_fee_usd),
  SUM(total_usd_priced_transactions),
  SUM(total_blob_gas_limit),
  SUM(total_blob_gas_target),
  SUM(total_chain_blocks),
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_0_25)
    THEN SUM(total_blobs_usage_0_25) END,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_25_50)
    THEN SUM(total_blobs_usage_25_50) END,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_50_75)
    THEN SUM(total_blobs_usage_50_75) END,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_75_100)
    THEN SUM(total_blobs_usage_75_100) END,
  CASE WHEN COUNT(total_execution_base_fee) = COUNT(*)
    THEN SUM(total_execution_base_fee)
  END,
  CASE WHEN COUNT(total_priority_fee) = COUNT(*)
    THEN SUM(total_priority_fee)
  END,
  CASE WHEN COUNT(total_execution_base_fee) = COUNT(*)
    THEN SUM(total_execution_base_fee_usd)
  END,
  CASE WHEN COUNT(total_priority_fee) = COUNT(*)
    THEN SUM(total_priority_fee_usd)
  END
FROM daily_metrics
GROUP BY category, rollup
`;

const METRICS_TABLES = [
  { table: "hourly_metrics", trunc: "hour" },
  { table: "daily_metrics", trunc: "day" },
  { table: "weekly_metrics", trunc: "week" },
  { table: "monthly_metrics", trunc: "month" },
  { table: "yearly_metrics", trunc: "year" },
] as const;

function buildMetricsSql(
  sql: string,
  { table, trunc }: (typeof METRICS_TABLES)[number]
) {
  return sql.replaceAll("{{table}}", table).replaceAll("{{trunc}}", trunc);
}

/**
 * Fills the hourly, daily, weekly, monthly, yearly and all-time metrics tables from the data in
 * the database. It only uses the data before `to`.
 */
// The execution fee data that setExecutionFeeData gives to each transaction
// and each block. Each transaction then pays 21000 × 7 wei of execution base
// fee and 21000 × (10 − 7) wei of priority fee.
const EXECUTION_FEE_DATA = {
  gasUsed: 21000,
  effectiveGasPrice: 10,
  baseFeePerGas: 7,
};

export const TX_EXECUTION_BASE_FEE = BigInt(
  EXECUTION_FEE_DATA.gasUsed * EXECUTION_FEE_DATA.baseFeePerGas
);
export const TX_PRIORITY_FEE = BigInt(
  EXECUTION_FEE_DATA.gasUsed *
    (EXECUTION_FEE_DATA.effectiveGasPrice - EXECUTION_FEE_DATA.baseFeePerGas)
);

// The fixtures have no execution fee data. This function gives the same data
// to all the transactions and blocks.
export async function setExecutionFeeData(prisma: BlobscanPrismaClient) {
  const { gasUsed, effectiveGasPrice, baseFeePerGas } = EXECUTION_FEE_DATA;

  await prisma.$transaction([
    prisma.transaction.updateMany({ data: { gasUsed, effectiveGasPrice } }),
    prisma.block.updateMany({ data: { baseFeePerGas } }),
  ]);
}

/**
 * Fills the network metrics tables and the address metrics tables from the
 * data before `to`. The address activity of the network metrics comes from
 * the address metrics, the same as in Dagster.
 */
export async function aggregateMetrics(
  prisma: BlobscanPrismaClient,
  { to = MAX_DATE }: { to?: string } = {}
) {
  await prisma.$transaction([
    ...buildAddressMetricsQueries(prisma, to),
    prisma.hourlyMetrics.deleteMany(),
    prisma.dailyMetrics.deleteMany(),
    prisma.weeklyMetrics.deleteMany(),
    prisma.monthlyMetrics.deleteMany(),
    prisma.yearlyMetrics.deleteMany(),
    prisma.allTimeMetrics.deleteMany(),
    ...METRICS_TABLES.flatMap((metricsTable) =>
      [
        AGGREGATE_TX_METRICS_SQL,
        AGGREGATE_BLOB_METRICS_SQL,
        AGGREGATE_ETH_PRICE_METRICS_SQL,
      ].map((sql) =>
        prisma.$executeRawUnsafe(buildMetricsSql(sql, metricsTable), to)
      )
    ),
    ...ADDRESS_ACTIVITY_TABLES.map(({ source, table, trunc }) =>
      prisma.$executeRawUnsafe(
        ADDRESS_ACTIVITY_SQL.replaceAll("{{source_table}}", source)
          .replaceAll("{{target_table}}", table)
          .replaceAll("{{trunc}}", trunc),
        MIN_DATE,
        to
      )
    ),
    prisma.$executeRawUnsafe(AGGREGATE_ALL_TIME_METRICS_SQL),
    prisma.$executeRawUnsafe(ADDRESS_ACTIVITY_ALL_TIME_SQL),
  ]);
}

// The address metrics use the Dagster SQL itself, with the same parameters.
const DAGSTER_SQL_DIR = path.resolve(
  __dirname,
  "../../../apps/dagster/src/analytics/defs/sql"
);

function readDagsterSql(name: string) {
  return fs
    .readFileSync(path.join(DAGSTER_SQL_DIR, name), "utf8")
    .replaceAll(":from", "$1::timestamp")
    .replaceAll(":to", "$2::timestamp");
}

const ADDRESS_METRICS_SQL = readDagsterSql("aggregate_address.sql");
const ADDRESS_ALL_TIME_METRICS_SQL = readDagsterSql(
  "aggregate_address_all_time.sql"
);

const ADDRESS_ROLLUP_METRICS_SQL = readDagsterSql(
  "aggregate_address_rollup.sql"
);

const ADDRESS_ACTIVITY_SQL = readDagsterSql("aggregate_address_activity.sql");
const ADDRESS_ACTIVITY_ALL_TIME_SQL = readDagsterSql(
  "aggregate_address_activity_all_time.sql"
);

const MIN_DATE = "1970-01-01T00:00:00.000Z";

// Each network level reads the address level of the same period.
const ADDRESS_ACTIVITY_TABLES = [
  { source: "address_hourly_metrics", table: "hourly_metrics", trunc: "hour" },
  { source: "address_daily_metrics", table: "daily_metrics", trunc: "day" },
  { source: "address_weekly_metrics", table: "weekly_metrics", trunc: "week" },
  {
    source: "address_monthly_metrics",
    table: "monthly_metrics",
    trunc: "month",
  },
  { source: "address_yearly_metrics", table: "yearly_metrics", trunc: "year" },
] as const;

const ADDRESS_METRICS_TABLES = [
  { table: "address_hourly_metrics", trunc: "hour" },
  { table: "address_daily_metrics", trunc: "day" },
] as const;

// In this order: the yearly level reads the monthly rows.
const ADDRESS_ROLLUP_METRICS_TABLES = [
  {
    source: "address_daily_metrics",
    table: "address_weekly_metrics",
    trunc: "week",
  },
  {
    source: "address_daily_metrics",
    table: "address_monthly_metrics",
    trunc: "month",
  },
  {
    source: "address_monthly_metrics",
    table: "address_yearly_metrics",
    trunc: "year",
  },
] as const;

function buildAddressMetricsQueries(prisma: BlobscanPrismaClient, to: string) {
  return [
    prisma.addressHourlyMetrics.deleteMany(),
    prisma.addressDailyMetrics.deleteMany(),
    prisma.addressWeeklyMetrics.deleteMany(),
    prisma.addressMonthlyMetrics.deleteMany(),
    prisma.addressYearlyMetrics.deleteMany(),
    prisma.addressAllTimeMetrics.deleteMany(),
    ...ADDRESS_METRICS_TABLES.map(({ table, trunc }) =>
      prisma.$executeRawUnsafe(
        ADDRESS_METRICS_SQL.replaceAll("{{target_table}}", table).replaceAll(
          "{{trunc}}",
          trunc
        ),
        MIN_DATE,
        to
      )
    ),
    ...ADDRESS_ROLLUP_METRICS_TABLES.map(({ source, table, trunc }) =>
      prisma.$executeRawUnsafe(
        ADDRESS_ROLLUP_METRICS_SQL.replaceAll("{{source_table}}", source)
          .replaceAll("{{target_table}}", table)
          .replaceAll("{{trunc}}", trunc),
        MIN_DATE,
        to
      )
    ),
    prisma.$executeRawUnsafe(ADDRESS_ALL_TIME_METRICS_SQL),
  ];
}

/**
 * Fills the address metrics tables from the data in the database, in the
 * same way as the Dagster address assets. The all-time table has the days
 * before the current day of the database, from the closed years, months and
 * days.
 */
export async function aggregateAddressMetrics(prisma: BlobscanPrismaClient) {
  await prisma.$transaction(buildAddressMetricsQueries(prisma, MAX_DATE));
}
