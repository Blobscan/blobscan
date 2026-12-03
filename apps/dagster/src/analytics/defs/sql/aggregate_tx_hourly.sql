WITH base AS (
  SELECT
    DATE_TRUNC('hour', tx.block_timestamp) AS period_start,
    CASE WHEN f.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END AS category,
    f.rollup,
    tx.block_number,
    tx.block_timestamp,
    b.slot,
    b.epoch,
    tx.hash,
    tx.to_id,
    t.first_block_number_as_receiver                         AS to_first_block_number,
    tx.from_id,
    f.first_block_number_as_sender                           AS from_first_block_number,
    b.blob_gas_price,
    tx.blob_gas_used,
    tx.blob_as_calldata_gas_used,
    tx.max_fee_per_blob_gas,
    (tx.blob_gas_used * b.blob_gas_price)                    AS blob_base_fee,
    (tx.blob_gas_used * tx.max_fee_per_blob_gas)             AS blob_max_fee,
    (tx.blob_as_calldata_gas_used * tx.gas_price)            AS blob_as_calldata_fee,
    (tx.blob_as_calldata_gas_used * tx.max_fee_per_blob_gas) AS blob_as_calldata_max_fee,
    -- The fees are in wei. 1e-18 changes them to ETH. A NUMERIC multiplication
    -- is exact, so the very small fees (1 wei per blob gas) are not lost.
    (tx.blob_gas_used * b.blob_gas_price * p.price * 1e-18)             AS blob_base_fee_usd,
    (tx.blob_as_calldata_gas_used * tx.gas_price * p.price * 1e-18)     AS blob_as_calldata_fee_usd,
    (tx.blob_gas_used * tx.max_fee_per_blob_gas * p.price * 1e-18)      AS blob_max_fee_usd
  FROM transaction tx
    JOIN block b ON b.hash = tx.block_hash
    JOIN address f ON f.address = tx.from_id
    JOIN address t ON t.address = tx.to_id
    -- Use only the ETH/USD price of the minute of the block, as the API does
    -- for the USD fees of a transaction. When that minute has no price, the
    -- USD fees of the transaction are NULL. An older price is not used, so a
    -- stopped price syncer gives NULL values and not old prices.
    LEFT JOIN eth_usd_price p ON p.timestamp = DATE_TRUNC('minute', tx.block_timestamp)
  WHERE tx.block_timestamp >= :from AND tx.block_timestamp < :to
    AND NOT EXISTS (
      SELECT 1 FROM transaction_fork tx_f
      WHERE tx_f.block_hash = tx.block_hash AND tx_f.hash = tx.hash
    )
),
block_metric AS (
  SELECT
    period_start,
    SUM(blob_gas_price)::DECIMAL AS total_blob_gas_price,
    COUNT(*)::INT            AS total_blocks,
    MAX(blob_gas_price)::DECIMAL AS max_blob_gas_price,
    MIN(blob_gas_price)::DECIMAL AS min_blob_gas_price
  FROM (
    SELECT DISTINCT ON (block_number)
      period_start,
      block_number,
      blob_gas_price
    FROM base
  ) deduped_blocks
  GROUP BY period_start
),
-- The forks of the chain. Dagster puts them here (see
-- build_chain_forks_sql in helpers.py). It has no rows when Dagster does not
-- know the chain.
chain_forks AS (
{{chain_forks}}
),
-- The slots that the indexer synced, from blockchain_sync_state. It has no
-- rows when the indexer has no sync state or Dagster does not know the chain.
synced_slots AS (
  SELECT
    s.last_lower_synced_slot AS first_slot,
    s.last_upper_synced_slot AS last_slot,
    f.genesis,
    f.seconds_per_slot
  FROM (
    SELECT last_lower_synced_slot, last_upper_synced_slot
    FROM blockchain_sync_state
    ORDER BY id
    LIMIT 1
  ) s
  CROSS JOIN (SELECT genesis, seconds_per_slot FROM chain_forks LIMIT 1) f
  WHERE s.last_lower_synced_slot IS NOT NULL
    AND s.last_upper_synced_slot IS NOT NULL
),
-- The hours of the window that get metrics rows: each hour with blob
-- transactions, and each hour whose slots the indexer synced completely. An
-- hour without blob transactions gets a global row too, so its blob space is
-- in the totals. An hour that the indexer did not sync gets no row, because
-- its transactions can be missing.
hours AS (
  SELECT DISTINCT period_start FROM base
  UNION
  SELECT h.period_start
  FROM synced_slots s
  CROSS JOIN (
    SELECT
      CAST(:from AS TIMESTAMPTZ) AT TIME ZONE 'UTC' AS window_start,
      CAST(:to AS TIMESTAMPTZ) AT TIME ZONE 'UTC' AS window_end
  ) w
  CROSS JOIN LATERAL generate_series(
    DATE_TRUNC('hour', w.window_start),
    w.window_end,
    INTERVAL '1 hour'
  ) AS h(period_start)
  WHERE h.period_start >= w.window_start
    AND h.period_start + INTERVAL '1 hour' <= w.window_end
    -- The first slot that starts in the hour is synced.
    AND CEIL(
      EXTRACT(EPOCH FROM (h.period_start - s.genesis)) / s.seconds_per_slot
    ) >= s.first_slot
    -- The last slot that starts in the hour is synced.
    AND CEIL(
      EXTRACT(EPOCH FROM (h.period_start + INTERVAL '1 hour' - s.genesis))
      / s.seconds_per_slot
    ) - 1 <= s.last_slot
),
-- The blob gas limit and target of each hour: the limit (or the target) of
-- each slot that starts in the hour, added together. A slot with no block (a
-- missed slot) is counted too, because its blob space was available. A slot
-- that starts after now() is not counted, so the in-progress hour gets only
-- the capacity of its past slots.
blob_capacity AS (
  SELECT
    p.period_start,
    SUM(s.slots * f.blob_gas_limit) AS total_blob_gas_limit,
    SUM(s.slots * f.blob_gas_target) AS total_blob_gas_target
  FROM hours p
  CROSS JOIN chain_forks f
  CROSS JOIN LATERAL (
    SELECT
      GREATEST(p.period_start, f.starts_at) AS window_start,
      LEAST(
        p.period_start + INTERVAL '1 hour',
        COALESCE(f.ends_at, 'infinity'::TIMESTAMP),
        (now() AT TIME ZONE 'UTC')::TIMESTAMP
      ) AS window_end
  ) w
  CROSS JOIN LATERAL (
    -- The number of slots that start in [window_start, window_end).
    SELECT
      CEIL(EXTRACT(EPOCH FROM (w.window_end - f.genesis)) / f.seconds_per_slot)
      - CEIL(EXTRACT(EPOCH FROM (w.window_start - f.genesis)) / f.seconds_per_slot)
      AS slots
  ) s
  WHERE w.window_end > w.window_start
  GROUP BY p.period_start
)
INSERT INTO hourly_metrics (
  period_start,
  category,
  rollup,

  -- ------------- GLOBAL-ONLY METRICS -------------
  total_blob_gas_price,
  total_blocks,
  max_blob_gas_price,
  min_blob_gas_price,
  total_blob_gas_limit,
  total_blob_gas_target,

  -- ------------- DIMENSIONAL METRICS -------------
  total_transactions,
  total_unique_receivers,
  total_unique_senders,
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

  -- Block range
  first_block_number,
  last_block_number,
  first_slot,
  last_slot,
  first_epoch,
  last_epoch,
  first_block_timestamp,
  last_block_timestamp,

  updated_at
)
SELECT
  hours.period_start,
  category,
  rollup,

  -- ------------- GLOBAL-ONLY METRICS -------------
  -- Only computed for the global grouping set (period_start)
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blob_gas_price), 0)
  END AS total_blob_gas_price,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN COALESCE(ANY_VALUE(total_blocks), 0)
  END AS total_blocks,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(max_blob_gas_price)
  END AS max_blob_gas_price,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(min_blob_gas_price)
  END AS min_blob_gas_price,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(total_blob_gas_limit)
  END AS total_blob_gas_limit,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(total_blob_gas_target)
  END AS total_blob_gas_target,

  -- ------------- DIMENSIONAL METRICS -------------
  COUNT(hash)::INT AS total_transactions,
  COUNT(
    DISTINCT CASE
      WHEN to_first_block_number = block_number THEN to_id
    END
  )::INT AS total_unique_receivers,
  COUNT(
    DISTINCT CASE
      WHEN from_first_block_number = block_number THEN from_id
    END
  )::INT AS total_unique_senders,
  COALESCE(SUM(blob_gas_used)::DECIMAL, 0) AS total_blob_gas_used,
  COALESCE(SUM(blob_as_calldata_gas_used)::DECIMAL, 0) AS total_blob_as_calldata_gas_used,
  COALESCE(SUM(blob_base_fee)::DECIMAL, 0) AS total_blob_base_fee,
  COALESCE(SUM(blob_max_fee)::DECIMAL, 0) AS total_blob_max_fee,
  COALESCE(SUM(blob_as_calldata_fee)::DECIMAL, 0) AS total_blob_as_calldata_fee,
  COALESCE(SUM(blob_as_calldata_max_fee)::DECIMAL, 0) AS total_blob_as_calldata_max_fee,
  COALESCE(SUM(max_fee_per_blob_gas)::DECIMAL, 0) AS total_max_blob_gas_fee,
  -- No COALESCE: the USD fees stay NULL when no transaction has a price.
  -- SUM skips the transactions without a price, so the total is partial when
  -- some minutes have no price.
  SUM(blob_base_fee_usd) AS total_blob_base_fee_usd,
  SUM(blob_as_calldata_fee_usd) AS total_blob_as_calldata_fee_usd,
  SUM(blob_max_fee_usd) AS total_blob_max_fee_usd,
  -- The divisor of a USD average. total_transactions also counts the
  -- transactions without a price, and these are not in the USD totals.
  COUNT(blob_base_fee_usd)::INT AS total_usd_priced_transactions,

  -- Block range. Each row gets the range of its own transactions. As a
  -- result, a category or a rollup row can have a smaller range than the
  -- global row. The epoch is NULL when the blocks have no epoch.
  MIN(block_number) AS first_block_number,
  MAX(block_number) AS last_block_number,
  MIN(slot) AS first_slot,
  MAX(slot) AS last_slot,
  MIN(epoch) AS first_epoch,
  MAX(epoch) AS last_epoch,
  MIN(block_timestamp) AS first_block_timestamp,
  MAX(block_timestamp) AS last_block_timestamp,

  now()
-- An hour without blob transactions has no base rows. It gets only the
-- global row, with zero usage and the blob space of its slots.
FROM hours
  LEFT JOIN base ON base.period_start = hours.period_start
  LEFT JOIN block_metric ON block_metric.period_start = hours.period_start
  LEFT JOIN blob_capacity ON blob_capacity.period_start = hours.period_start
GROUP BY GROUPING SETS (
  (hours.period_start, category),
  (hours.period_start, rollup),
  (hours.period_start)
)
HAVING NOT (
  GROUPING(rollup) = 0 AND
  rollup IS NULL
)
AND NOT (
  GROUPING(category) = 0 AND
  category IS NULL
)
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_blob_gas_price = EXCLUDED.total_blob_gas_price,
  total_blocks = EXCLUDED.total_blocks,
  max_blob_gas_price = EXCLUDED.max_blob_gas_price,
  min_blob_gas_price = EXCLUDED.min_blob_gas_price,
  total_blob_gas_limit = EXCLUDED.total_blob_gas_limit,
  total_blob_gas_target = EXCLUDED.total_blob_gas_target,

  total_transactions = EXCLUDED.total_transactions,
  total_unique_receivers = EXCLUDED.total_unique_receivers,
  total_unique_senders = EXCLUDED.total_unique_senders,
  total_blob_gas_used = EXCLUDED.total_blob_gas_used,
  total_blob_as_calldata_gas_used = EXCLUDED.total_blob_as_calldata_gas_used,
  total_blob_base_fee = EXCLUDED.total_blob_base_fee,
  total_blob_max_fee = EXCLUDED.total_blob_max_fee,
  total_blob_as_calldata_fee = EXCLUDED.total_blob_as_calldata_fee,
  total_blob_as_calldata_max_fee = EXCLUDED.total_blob_as_calldata_max_fee,
  total_max_blob_gas_fee = EXCLUDED.total_max_blob_gas_fee,
  total_blob_base_fee_usd = EXCLUDED.total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd = EXCLUDED.total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd = EXCLUDED.total_blob_max_fee_usd,
  total_usd_priced_transactions = EXCLUDED.total_usd_priced_transactions,

  -- Block range
  first_block_number = EXCLUDED.first_block_number,
  last_block_number = EXCLUDED.last_block_number,
  first_slot = EXCLUDED.first_slot,
  last_slot = EXCLUDED.last_slot,
  first_epoch = EXCLUDED.first_epoch,
  last_epoch = EXCLUDED.last_epoch,
  first_block_timestamp = EXCLUDED.first_block_timestamp,
  last_block_timestamp = EXCLUDED.last_block_timestamp,

  updated_at = now()
