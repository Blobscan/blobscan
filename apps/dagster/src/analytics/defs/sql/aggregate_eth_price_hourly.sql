-- The ETH price metrics are global-only metrics. Thus, only the global row
-- (no category and no rollup) gets them. The row can already exist, because
-- the transaction aggregation creates it.
--
-- The hourly catch-up schedule calculates the last 3 hours again. For ETH
-- prices that are loaded later than that, backfill the hourly partitions.
--
-- A new row is for an hour that has no blob transactions yet, so its
-- execution fees are 0, not NULL: a NULL fee makes the day, the month and
-- all time NULL (see
-- docs/adr/0002-null-execution-fees-for-incomplete-periods.md). The ON
-- CONFLICT clause keeps their current values, because the transaction
-- aggregation owns them. The USD execution fees stay NULL, as in an hour without blob
-- transactions in aggregate_tx_hourly.sql.
INSERT INTO hourly_metrics (
  period_start,
  category,
  rollup,

  total_eth_price,
  total_eth_price_count,
  max_eth_price,
  min_eth_price,
  max_eth_price_at,
  min_eth_price_at,

  total_execution_base_fee,
  total_priority_fee,

  updated_at
)
SELECT
  DATE_TRUNC('hour', p.timestamp) AS period_start,
  NULL::category AS category,
  NULL::rollup AS rollup,

  SUM(p.price)::DOUBLE PRECISION AS total_eth_price,
  COUNT(*)::INT AS total_eth_price_count,
  MAX(p.price)::DOUBLE PRECISION AS max_eth_price,
  MIN(p.price)::DOUBLE PRECISION AS min_eth_price,
  -- The timestamp of the price row with the extreme price. When many rows
  -- have the extreme price, use the earliest row.
  (ARRAY_AGG(p.timestamp ORDER BY p.price DESC, p.timestamp ASC))[1] AS max_eth_price_at,
  (ARRAY_AGG(p.timestamp ORDER BY p.price ASC, p.timestamp ASC))[1] AS min_eth_price_at,

  0 AS total_execution_base_fee,
  0 AS total_priority_fee,

  now()
FROM eth_usd_price p
WHERE p.timestamp >= :from AND p.timestamp < :to
GROUP BY DATE_TRUNC('hour', p.timestamp)
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_eth_price = EXCLUDED.total_eth_price,
  total_eth_price_count = EXCLUDED.total_eth_price_count,
  max_eth_price = EXCLUDED.max_eth_price,
  min_eth_price = EXCLUDED.min_eth_price,
  max_eth_price_at = EXCLUDED.max_eth_price_at,
  min_eth_price_at = EXCLUDED.min_eth_price_at,

  total_execution_base_fee = hourly_metrics.total_execution_base_fee,
  total_priority_fee = hourly_metrics.total_priority_fee,

  updated_at = now()
