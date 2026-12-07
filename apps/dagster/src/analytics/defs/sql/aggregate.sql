INSERT INTO {{target_table}} (
  period_start,
  category,
  rollup,

  -- ------------- GLOBAL-ONLY METRICS -------------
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
  total_blobs,
  total_unique_blobs,
  total_blob_size,
  total_blob_usage_size,
  total_blobs_usage_0_25,
  total_blobs_usage_25_50,
  total_blobs_usage_50_75,
  total_blobs_usage_75_100,
  total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd,
  total_usd_priced_transactions,
  total_execution_base_fee,
  total_priority_fee,
  total_execution_base_fee_usd,
  total_priority_fee_usd,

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
  DATE_TRUNC('{{trunc}}', period_start) AS period_start,
  category,
  rollup,

  -- ------------- GLOBAL-ONLY METRICS -------------
  SUM(total_blob_gas_price) AS total_blob_gas_price,
  SUM(total_blocks) AS total_blocks,
  MAX(max_blob_gas_price) AS max_blob_gas_price,
  MIN(min_blob_gas_price) AS min_blob_gas_price,
  SUM(total_eth_price) AS total_eth_price,
  SUM(total_eth_price_count) AS total_eth_price_count,
  MAX(max_eth_price) AS max_eth_price,
  MIN(min_eth_price) AS min_eth_price,
  -- The time of each maximum and minimum value comes from the source row
  -- with that value. When many rows have the same value, use the earliest time.
  -- The value sorts NULLS LAST: a row without a value (for example, an hour
  -- with ETH prices but no blocks) must not give its NULL time.
  -- The time sorts NULLS FIRST: a row that has the value but no time was
  -- aggregated before the time columns were added. Its time is not known,
  -- and it can be earlier than the other rows. Thus, the result is NULL until
  -- the backfill, not a time that can be wrong.
  (ARRAY_AGG(max_blob_gas_price_at ORDER BY max_blob_gas_price DESC NULLS LAST, max_blob_gas_price_at ASC NULLS FIRST))[1]
    AS max_blob_gas_price_at,
  (ARRAY_AGG(min_blob_gas_price_at ORDER BY min_blob_gas_price ASC NULLS LAST, min_blob_gas_price_at ASC NULLS FIRST))[1]
    AS min_blob_gas_price_at,
  (ARRAY_AGG(max_eth_price_at ORDER BY max_eth_price DESC NULLS LAST, max_eth_price_at ASC NULLS FIRST))[1]
    AS max_eth_price_at,
  (ARRAY_AGG(min_eth_price_at ORDER BY min_eth_price ASC NULLS LAST, min_eth_price_at ASC NULLS FIRST))[1]
    AS min_eth_price_at,
  SUM(total_blob_gas_limit) AS total_blob_gas_limit,
  SUM(total_blob_gas_target) AS total_blob_gas_target,
  -- The block count is NULL when a source row has a blob gas limit but no
  -- block count: the row was aggregated before the column was added. Then
  -- the limit and the block count always come from the same rows, and
  -- total_blob_gas_limit / total_chain_blocks is correct (see the README).
  CASE WHEN COUNT(total_chain_blocks) = COUNT(total_blob_gas_limit)
    THEN SUM(total_chain_blocks)
  END AS total_chain_blocks,

  -- ------------- DIMENSIONAL METRICS -------------

  SUM(total_transactions) AS total_transactions,
  SUM(total_unique_receivers) AS total_unique_receivers,
  SUM(total_unique_senders) AS total_unique_senders,
  SUM(total_blob_gas_used) AS total_blob_gas_used,
  SUM(total_blob_as_calldata_gas_used) AS total_blob_as_calldata_gas_used,
  SUM(total_blob_base_fee) AS total_blob_base_fee,
  SUM(total_blob_max_fee) AS total_blob_max_fee,
  SUM(total_blob_as_calldata_fee) AS total_blob_as_calldata_fee,
  SUM(total_blob_as_calldata_max_fee) AS total_blob_as_calldata_max_fee,
  SUM(total_max_blob_gas_fee) AS total_max_blob_gas_fee,
  SUM(total_blobs) AS total_blobs,
  SUM(total_unique_blobs) AS total_unique_blobs,
  SUM(total_blob_size) AS total_blob_size,
  SUM(total_blob_usage_size) AS total_blob_usage_size,
  -- A source row with blobs and no range counts was aggregated before the
  -- range columns existed. Then the period has no range counts, because a
  -- part of its blobs is not in them. A row without blobs has no counts too,
  -- and does not make the period incomplete.
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_0_25)
    THEN SUM(total_blobs_usage_0_25) END AS total_blobs_usage_0_25,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_25_50)
    THEN SUM(total_blobs_usage_25_50) END AS total_blobs_usage_25_50,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_50_75)
    THEN SUM(total_blobs_usage_50_75) END AS total_blobs_usage_50_75,
  CASE WHEN COUNT(total_blobs) = COUNT(total_blobs_usage_75_100)
    THEN SUM(total_blobs_usage_75_100) END AS total_blobs_usage_75_100,
  SUM(total_blob_base_fee_usd) AS total_blob_base_fee_usd,
  SUM(total_blob_as_calldata_fee_usd) AS total_blob_as_calldata_fee_usd,
  SUM(total_blob_max_fee_usd) AS total_blob_max_fee_usd,
  SUM(total_usd_priced_transactions) AS total_usd_priced_transactions,
  -- The execution fees are NULL when one or more source rows are NULL.
  -- Dagster does not write a partial sum. See
  -- docs/adr/0002-null-execution-fees-for-incomplete-periods.md.
  CASE WHEN COUNT(total_execution_base_fee) = COUNT(*)
    THEN SUM(total_execution_base_fee)
  END AS total_execution_base_fee,
  CASE WHEN COUNT(total_priority_fee) = COUNT(*)
    THEN SUM(total_priority_fee)
  END AS total_priority_fee,
  CASE WHEN COUNT(total_execution_base_fee) = COUNT(*)
    THEN SUM(total_execution_base_fee_usd)
  END AS total_execution_base_fee_usd,
  CASE WHEN COUNT(total_priority_fee) = COUNT(*)
    THEN SUM(total_priority_fee_usd)
  END AS total_priority_fee_usd,

  -- Block range
  MIN(first_block_number) AS first_block_number,
  MAX(last_block_number) AS last_block_number,
  MIN(first_slot) AS first_slot,
  MAX(last_slot) AS last_slot,
  MIN(first_epoch) AS first_epoch,
  MAX(last_epoch) AS last_epoch,
  MIN(first_block_timestamp) AS first_block_timestamp,
  MAX(last_block_timestamp) AS last_block_timestamp,

  now()
FROM {{source_table}}
WHERE period_start >= :from AND period_start < :to
GROUP BY DATE_TRUNC('{{trunc}}', period_start), category, rollup
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_blob_gas_price = EXCLUDED.total_blob_gas_price,
  total_blocks = EXCLUDED.total_blocks,
  max_blob_gas_price = EXCLUDED.max_blob_gas_price,
  min_blob_gas_price = EXCLUDED.min_blob_gas_price,
  total_eth_price = EXCLUDED.total_eth_price,
  total_eth_price_count = EXCLUDED.total_eth_price_count,
  max_eth_price = EXCLUDED.max_eth_price,
  min_eth_price = EXCLUDED.min_eth_price,
  max_blob_gas_price_at = EXCLUDED.max_blob_gas_price_at,
  min_blob_gas_price_at = EXCLUDED.min_blob_gas_price_at,
  max_eth_price_at = EXCLUDED.max_eth_price_at,
  min_eth_price_at = EXCLUDED.min_eth_price_at,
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
  total_blobs = EXCLUDED.total_blobs,
  total_unique_blobs = EXCLUDED.total_unique_blobs,
  total_blob_size = EXCLUDED.total_blob_size,
  total_blob_usage_size = EXCLUDED.total_blob_usage_size,
  total_blobs_usage_0_25 = EXCLUDED.total_blobs_usage_0_25,
  total_blobs_usage_25_50 = EXCLUDED.total_blobs_usage_25_50,
  total_blobs_usage_50_75 = EXCLUDED.total_blobs_usage_50_75,
  total_blobs_usage_75_100 = EXCLUDED.total_blobs_usage_75_100,
  total_blob_base_fee_usd = EXCLUDED.total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd = EXCLUDED.total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd = EXCLUDED.total_blob_max_fee_usd,
  total_usd_priced_transactions = EXCLUDED.total_usd_priced_transactions,
  total_execution_base_fee = EXCLUDED.total_execution_base_fee,
  total_priority_fee = EXCLUDED.total_priority_fee,
  total_execution_base_fee_usd = EXCLUDED.total_execution_base_fee_usd,
  total_priority_fee_usd = EXCLUDED.total_priority_fee_usd,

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
