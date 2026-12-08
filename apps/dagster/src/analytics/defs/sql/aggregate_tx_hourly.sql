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
    (tx.blob_gas_used * tx.max_fee_per_blob_gas * p.price * 1e-18)      AS blob_max_fee_usd,
    -- The execution fees are NULL when the transaction or its block has no
    -- execution fee data. The backfill and the indexer fill these columns.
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
    JOIN address t ON t.address = tx.to_id
    -- Use only the ETH/USD price of the minute of the block, as the API does
    -- for the USD fees of a transaction. When that minute has no price, the
    -- USD fees of the transaction are NULL. An older price is not used, so a
    -- stopped price syncer gives NULL values and not old prices.
    LEFT JOIN eth_usd_price p ON p.timestamp = DATE_TRUNC('minute', tx.block_timestamp)
    -- The execution fees of the transaction, in wei. They are NULL when the
    -- transaction or its block has no execution fee data.
    CROSS JOIN LATERAL (
      SELECT
        tx.gas_used * b.base_fee_per_gas                            AS execution_base_fee,
        tx.gas_used * (tx.effective_gas_price - b.base_fee_per_gas) AS priority_fee
    ) fee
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
    MIN(blob_gas_price)::DECIMAL AS min_blob_gas_price,
    -- The last block with blobs of the hour. An hour without its end
    -- boundary uses it as the end of its blob space (see hour_ends).
    MAX(block_number)            AS last_block_number,
    MAX(block_timestamp)         AS last_block_timestamp,
    -- The timestamp of the block with the extreme blob gas price. When many
    -- blocks have the extreme price, use the earliest block.
    (ARRAY_AGG(block_timestamp ORDER BY blob_gas_price DESC, block_timestamp ASC))[1]
      AS max_blob_gas_price_at,
    (ARRAY_AGG(block_timestamp ORDER BY blob_gas_price ASC, block_timestamp ASC))[1]
      AS min_blob_gas_price_at
  FROM (
    SELECT DISTINCT ON (block_number)
      period_start,
      block_number,
      block_timestamp,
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
hour_window AS (
  SELECT
    CAST(:from AS TIMESTAMPTZ) AT TIME ZONE 'UTC' AS window_start,
    CAST(:to AS TIMESTAMPTZ) AT TIME ZONE 'UTC' AS window_end
),
-- The hours of the window with a block time boundary at their start and at
-- their end (see bounded_hours.sql).
bounded_hours AS (
{{bounded_hours}}
),
-- The hours of the window that get metrics rows: each hour with blob
-- transactions, and each bounded hour. An hour without blob transactions gets
-- a global row too, so its blob space is in the totals.
hours AS (
  SELECT DISTINCT period_start FROM base
  UNION
  SELECT period_start FROM bounded_hours
),
-- The end of the known blocks of each hour. An hour with its end boundary
-- has all its blocks. An hour without its end boundary (for example the
-- in-progress hour) has its blocks up to its last block with blobs. The
-- indexer did not send the boundary yet, thus the hour can get more blocks.
hour_ends AS (
  SELECT
    p.period_start,
    end_b.block_number IS NOT NULL AS has_end_boundary,
    bm.last_block_number,
    bm.last_block_timestamp
  FROM hours p
  LEFT JOIN block_time_boundary end_b
    ON end_b.boundary_time = p.period_start + INTERVAL '1 hour'
  LEFT JOIN block_metric bm ON bm.period_start = p.period_start
),
-- Each part of an hour that has one fork: the full hour, or the part before
-- or after a fork activation. Its blocks are the difference of the block
-- numbers of the boundaries at its start and at its end. A block number is
-- NULL when its boundary is missing.
--
-- In an hour without its end boundary, the part with the last block with
-- blobs ends at that block. Block numbers have no gaps, thus the difference
-- also counts the blocks without blobs before that block. The blob gas used
-- after that block is zero, thus the usage and the blob space cover the same
-- blocks. A part after that block has no known blocks, and it is not used.
-- When the end boundary comes, the hour is aggregated again (by the catch-up
-- schedule, or by the late-data sensor for an older hour), and the values
-- include all the blocks of the hour.
hour_fork_parts AS (
  SELECT
    p.period_start,
    p.last_block_number,
    f.blob_gas_limit,
    f.blob_gas_target,
    w.window_start,
    w.window_end,
    -- The known blocks of the part go up to its end boundary: the hour has
    -- its end boundary, or the part ends before the last block with blobs.
    p.has_end_boundary OR w.window_end <= p.last_block_timestamp
      AS ends_at_boundary,
    -- The part has known blocks: the hour has its end boundary, or the part
    -- starts before the last block with blobs.
    p.has_end_boundary OR w.window_start <= p.last_block_timestamp
      AS has_known_blocks
  FROM hour_ends p
  CROSS JOIN chain_forks f
  CROSS JOIN LATERAL (
    SELECT
      GREATEST(p.period_start, f.starts_at) AS window_start,
      LEAST(
        p.period_start + INTERVAL '1 hour',
        COALESCE(f.ends_at, 'infinity'::TIMESTAMP)
      ) AS window_end
  ) w
  WHERE w.window_end > w.window_start
),
hour_fork_blocks AS (
  SELECT
    part.period_start,
    part.blob_gas_limit,
    part.blob_gas_target,
    CASE
      WHEN part.ends_at_boundary THEN end_b.block_number
      ELSE part.last_block_number
    END - start_b.block_number AS blocks
  FROM hour_fork_parts part
  LEFT JOIN block_time_boundary start_b ON start_b.boundary_time = part.window_start
  LEFT JOIN block_time_boundary end_b ON end_b.boundary_time = part.window_end
  WHERE part.has_known_blocks
),
-- The blob gas limit and target of each hour. Each one is the limit (or the
-- target) of each block of the hour, added together. total_chain_blocks is
-- the number of blocks of the hour. A block counts with or without blobs. A
-- slot with no block (a missed slot) is not counted. The values are NULL when
-- a boundary that a part needs is missing, for example before the indexer
-- sends boundaries. An hour without its end boundary counts its blocks up to
-- its last block with blobs (see hour_fork_blocks).
blob_capacity AS (
  SELECT
    period_start,
    CASE WHEN COUNT(*) = COUNT(blocks)
      THEN SUM(blocks * blob_gas_limit)
    END AS total_blob_gas_limit,
    CASE WHEN COUNT(*) = COUNT(blocks)
      THEN SUM(blocks * blob_gas_target)
    END AS total_blob_gas_target,
    CASE WHEN COUNT(*) = COUNT(blocks)
      THEN SUM(blocks)::INT
    END AS total_chain_blocks
  FROM hour_fork_blocks
  GROUP BY period_start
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
  max_blob_gas_price_at,
  min_blob_gas_price_at,
  total_blob_gas_limit,
  total_blob_gas_target,
  total_chain_blocks,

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
  total_execution_base_fee,
  total_priority_fee,
  total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd,
  total_execution_base_fee_usd,
  total_priority_fee_usd,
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
    THEN ANY_VALUE(max_blob_gas_price_at)
  END AS max_blob_gas_price_at,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(min_blob_gas_price_at)
  END AS min_blob_gas_price_at,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(total_blob_gas_limit)
  END AS total_blob_gas_limit,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(total_blob_gas_target)
  END AS total_blob_gas_target,
  CASE WHEN GROUPING(category) = 1 AND GROUPING(rollup) = 1
    THEN ANY_VALUE(total_chain_blocks)
  END AS total_chain_blocks,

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
  -- The execution fees are NULL when one or more transactions of the row
  -- have no execution fee data. Dagster does not write a partial sum. See
  -- docs/adr/0002-null-execution-fees-for-incomplete-periods.md. An hour
  -- without blob transactions has a single row with no transaction, and its
  -- execution fees are 0.
  CASE WHEN COUNT(hash) = 0 OR BOOL_AND(has_execution_fee_data)
    THEN COALESCE(SUM(execution_base_fee)::DECIMAL, 0)
  END AS total_execution_base_fee,
  CASE WHEN COUNT(hash) = 0 OR BOOL_AND(has_execution_fee_data)
    THEN COALESCE(SUM(priority_fee)::DECIMAL, 0)
  END AS total_priority_fee,
  -- No COALESCE: the USD fees stay NULL when no transaction has a price.
  -- SUM skips the transactions without a price, so the total is partial when
  -- some minutes have no price.
  SUM(blob_base_fee_usd) AS total_blob_base_fee_usd,
  SUM(blob_as_calldata_fee_usd) AS total_blob_as_calldata_fee_usd,
  SUM(blob_max_fee_usd) AS total_blob_max_fee_usd,
  CASE WHEN COUNT(hash) = 0 OR BOOL_AND(has_execution_fee_data)
    THEN SUM(execution_base_fee_usd)
  END AS total_execution_base_fee_usd,
  CASE WHEN COUNT(hash) = 0 OR BOOL_AND(has_execution_fee_data)
    THEN SUM(priority_fee_usd)
  END AS total_priority_fee_usd,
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
-- global row, with zero usage and the blob space of its blocks.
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
  max_blob_gas_price_at = EXCLUDED.max_blob_gas_price_at,
  min_blob_gas_price_at = EXCLUDED.min_blob_gas_price_at,
  total_blob_gas_limit = EXCLUDED.total_blob_gas_limit,
  total_blob_gas_target = EXCLUDED.total_blob_gas_target,
  total_chain_blocks = EXCLUDED.total_chain_blocks,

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
  total_execution_base_fee = EXCLUDED.total_execution_base_fee,
  total_priority_fee = EXCLUDED.total_priority_fee,
  total_blob_base_fee_usd = EXCLUDED.total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd = EXCLUDED.total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd = EXCLUDED.total_blob_max_fee_usd,
  total_execution_base_fee_usd = EXCLUDED.total_execution_base_fee_usd,
  total_priority_fee_usd = EXCLUDED.total_priority_fee_usd,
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
