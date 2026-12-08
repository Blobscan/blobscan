WITH cutoffs AS (
  SELECT
    date_trunc('year',  now()) AS cur_year,
    date_trunc('month', now()) AS cur_month,
    date_trunc('day',   now()) AS cur_day,
    date_trunc('hour',  now()) AS cur_hour
),

unioned AS (
  -- List the columns by name. UNION ALL matches columns by position, and the
  -- column order of the source tables can be different.
  -- YEARLY: all completed years
  SELECT
    y.category,
    y.rollup,
    y.total_blob_base_fee,
    y.total_blob_gas_price,
    y.total_blocks,
    y.max_blob_gas_price,
    y.min_blob_gas_price,
    y.total_eth_price,
    y.total_eth_price_count,
    y.max_eth_price,
    y.min_eth_price,
    y.max_blob_gas_price_at,
    y.min_blob_gas_price_at,
    y.max_eth_price_at,
    y.min_eth_price_at,
    y.total_blob_as_calldata_fee,
    y.total_blob_as_calldata_gas_used,
    y.total_blob_as_calldata_max_fee,
    y.total_blob_gas_used,
    y.total_blob_max_fee,
    y.total_blobs,
    y.total_blob_size,
    y.total_blob_usage_size,
    y.total_transactions,
    y.total_unique_blobs,
    y.total_unique_receivers,
    y.total_unique_senders,
    y.total_max_blob_gas_fee,
    y.total_blob_base_fee_usd,
    y.total_blob_as_calldata_fee_usd,
    y.total_blob_max_fee_usd,
    y.total_usd_priced_transactions,
    y.total_blob_gas_limit,
    y.total_blob_gas_target,
    y.total_chain_blocks,
    y.total_blobs_usage_0_25,
    y.total_blobs_usage_25_50,
    y.total_blobs_usage_50_75,
    y.total_blobs_usage_75_100,
    y.total_execution_base_fee,
    y.total_priority_fee,
    y.total_execution_base_fee_usd,
    y.total_priority_fee_usd,

    -- Block range
    y.first_block_number,
    y.last_block_number,
    y.first_slot,
    y.last_slot,
    y.first_epoch,
    y.last_epoch,
    y.first_block_timestamp,
    y.last_block_timestamp
  FROM yearly_metrics y
  CROSS JOIN cutoffs c
  WHERE y.period_start < c.cur_year

  UNION ALL

  -- MONTHLY: completed months within the current year (not covered by yearly)
  SELECT
    m.category,
    m.rollup,
    m.total_blob_base_fee,
    m.total_blob_gas_price,
    m.total_blocks,
    m.max_blob_gas_price,
    m.min_blob_gas_price,
    m.total_eth_price,
    m.total_eth_price_count,
    m.max_eth_price,
    m.min_eth_price,
    m.max_blob_gas_price_at,
    m.min_blob_gas_price_at,
    m.max_eth_price_at,
    m.min_eth_price_at,
    m.total_blob_as_calldata_fee,
    m.total_blob_as_calldata_gas_used,
    m.total_blob_as_calldata_max_fee,
    m.total_blob_gas_used,
    m.total_blob_max_fee,
    m.total_blobs,
    m.total_blob_size,
    m.total_blob_usage_size,
    m.total_transactions,
    m.total_unique_blobs,
    m.total_unique_receivers,
    m.total_unique_senders,
    m.total_max_blob_gas_fee,
    m.total_blob_base_fee_usd,
    m.total_blob_as_calldata_fee_usd,
    m.total_blob_max_fee_usd,
    m.total_usd_priced_transactions,
    m.total_blob_gas_limit,
    m.total_blob_gas_target,
    m.total_chain_blocks,
    m.total_blobs_usage_0_25,
    m.total_blobs_usage_25_50,
    m.total_blobs_usage_50_75,
    m.total_blobs_usage_75_100,
    m.total_execution_base_fee,
    m.total_priority_fee,
    m.total_execution_base_fee_usd,
    m.total_priority_fee_usd,

    -- Block range
    m.first_block_number,
    m.last_block_number,
    m.first_slot,
    m.last_slot,
    m.first_epoch,
    m.last_epoch,
    m.first_block_timestamp,
    m.last_block_timestamp
  FROM monthly_metrics m
  CROSS JOIN cutoffs c
  WHERE m.period_start >= c.cur_year
    AND m.period_start <  c.cur_month

  UNION ALL

  -- DAILY: completed days within the current month (not covered by monthly)
  SELECT
    d.category,
    d.rollup,
    d.total_blob_base_fee,
    d.total_blob_gas_price,
    d.total_blocks,
    d.max_blob_gas_price,
    d.min_blob_gas_price,
    d.total_eth_price,
    d.total_eth_price_count,
    d.max_eth_price,
    d.min_eth_price,
    d.max_blob_gas_price_at,
    d.min_blob_gas_price_at,
    d.max_eth_price_at,
    d.min_eth_price_at,
    d.total_blob_as_calldata_fee,
    d.total_blob_as_calldata_gas_used,
    d.total_blob_as_calldata_max_fee,
    d.total_blob_gas_used,
    d.total_blob_max_fee,
    d.total_blobs,
    d.total_blob_size,
    d.total_blob_usage_size,
    d.total_transactions,
    d.total_unique_blobs,
    d.total_unique_receivers,
    d.total_unique_senders,
    d.total_max_blob_gas_fee,
    d.total_blob_base_fee_usd,
    d.total_blob_as_calldata_fee_usd,
    d.total_blob_max_fee_usd,
    d.total_usd_priced_transactions,
    d.total_blob_gas_limit,
    d.total_blob_gas_target,
    d.total_chain_blocks,
    d.total_blobs_usage_0_25,
    d.total_blobs_usage_25_50,
    d.total_blobs_usage_50_75,
    d.total_blobs_usage_75_100,
    d.total_execution_base_fee,
    d.total_priority_fee,
    d.total_execution_base_fee_usd,
    d.total_priority_fee_usd,

    -- Block range
    d.first_block_number,
    d.last_block_number,
    d.first_slot,
    d.last_slot,
    d.first_epoch,
    d.last_epoch,
    d.first_block_timestamp,
    d.last_block_timestamp
  FROM daily_metrics d
  CROSS JOIN cutoffs c
  WHERE d.period_start >= c.cur_month
    AND d.period_start <  c.cur_day

  UNION ALL

  -- HOURLY: hours within the current day (not covered by daily)
  SELECT
    h.category,
    h.rollup,
    h.total_blob_base_fee,
    h.total_blob_gas_price,
    h.total_blocks,
    h.max_blob_gas_price,
    h.min_blob_gas_price,
    h.total_eth_price,
    h.total_eth_price_count,
    h.max_eth_price,
    h.min_eth_price,
    h.max_blob_gas_price_at,
    h.min_blob_gas_price_at,
    h.max_eth_price_at,
    h.min_eth_price_at,
    h.total_blob_as_calldata_fee,
    h.total_blob_as_calldata_gas_used,
    h.total_blob_as_calldata_max_fee,
    h.total_blob_gas_used,
    h.total_blob_max_fee,
    h.total_blobs,
    h.total_blob_size,
    h.total_blob_usage_size,
    h.total_transactions,
    h.total_unique_blobs,
    h.total_unique_receivers,
    h.total_unique_senders,
    h.total_max_blob_gas_fee,
    h.total_blob_base_fee_usd,
    h.total_blob_as_calldata_fee_usd,
    h.total_blob_max_fee_usd,
    h.total_usd_priced_transactions,
    h.total_blob_gas_limit,
    h.total_blob_gas_target,
    h.total_chain_blocks,
    h.total_blobs_usage_0_25,
    h.total_blobs_usage_25_50,
    h.total_blobs_usage_50_75,
    h.total_blobs_usage_75_100,
    h.total_execution_base_fee,
    h.total_priority_fee,
    h.total_execution_base_fee_usd,
    h.total_priority_fee_usd,

    -- Block range
    h.first_block_number,
    h.last_block_number,
    h.first_slot,
    h.last_slot,
    h.first_epoch,
    h.last_epoch,
    h.first_block_timestamp,
    h.last_block_timestamp
  FROM hourly_metrics h
  CROSS JOIN cutoffs c
  WHERE h.period_start >= c.cur_day
    AND h.period_start <= c.cur_hour
),

aggregated AS (
  SELECT
    u.category,
    u.rollup,

    SUM(u.total_blob_base_fee)              AS total_blob_base_fee,
    SUM(u.total_blob_gas_price)             AS total_blob_gas_price,
    SUM(u.total_blocks)                     AS total_blocks,
    MAX(u.max_blob_gas_price)               AS max_blob_gas_price,
    MIN(u.min_blob_gas_price)               AS min_blob_gas_price,
    SUM(u.total_eth_price)                  AS total_eth_price,
    SUM(u.total_eth_price_count)          AS total_eth_price_count,
    MAX(u.max_eth_price)                    AS max_eth_price,
    MIN(u.min_eth_price)                    AS min_eth_price,
    -- The time of each maximum and minimum value comes from the source row
    -- with that value. When many rows have the same value, use the earliest time.
    -- The value sorts NULLS LAST: a row without a value must not give its
    -- NULL time. The time sorts NULLS FIRST: a row that has the value but no
    -- time was aggregated before the time columns were added. Its time is not
    -- known, so the result is NULL until the backfill.
    (ARRAY_AGG(u.max_blob_gas_price_at ORDER BY u.max_blob_gas_price DESC NULLS LAST, u.max_blob_gas_price_at ASC NULLS FIRST))[1]
                                            AS max_blob_gas_price_at,
    (ARRAY_AGG(u.min_blob_gas_price_at ORDER BY u.min_blob_gas_price ASC NULLS LAST, u.min_blob_gas_price_at ASC NULLS FIRST))[1]
                                            AS min_blob_gas_price_at,
    (ARRAY_AGG(u.max_eth_price_at ORDER BY u.max_eth_price DESC NULLS LAST, u.max_eth_price_at ASC NULLS FIRST))[1]
                                            AS max_eth_price_at,
    (ARRAY_AGG(u.min_eth_price_at ORDER BY u.min_eth_price ASC NULLS LAST, u.min_eth_price_at ASC NULLS FIRST))[1]
                                            AS min_eth_price_at,

    SUM(u.total_blob_as_calldata_fee)       AS total_blob_as_calldata_fee,
    SUM(u.total_blob_as_calldata_gas_used)  AS total_blob_as_calldata_gas_used,
    SUM(u.total_blob_as_calldata_max_fee)   AS total_blob_as_calldata_max_fee,
    SUM(u.total_blob_gas_used)              AS total_blob_gas_used,
    SUM(u.total_blob_max_fee)               AS total_blob_max_fee,
    SUM(u.total_blobs)                      AS total_blobs,
    SUM(u.total_blob_size)                  AS total_blob_size,
    SUM(u.total_blob_usage_size)            AS total_blob_usage_size,
    SUM(u.total_transactions)               AS total_transactions,
    SUM(u.total_unique_blobs)               AS total_unique_blobs,
    SUM(u.total_unique_receivers)           AS total_unique_receivers,
    SUM(u.total_unique_senders)             AS total_unique_senders,
    SUM(u.total_max_blob_gas_fee)           AS total_max_blob_gas_fee,
    SUM(u.total_blob_base_fee_usd)          AS total_blob_base_fee_usd,
    SUM(u.total_blob_as_calldata_fee_usd)   AS total_blob_as_calldata_fee_usd,
    SUM(u.total_blob_max_fee_usd)           AS total_blob_max_fee_usd,
    SUM(u.total_usd_priced_transactions)    AS total_usd_priced_transactions,
    SUM(u.total_blob_gas_limit)    AS total_blob_gas_limit,
    SUM(u.total_blob_gas_target)   AS total_blob_gas_target,
    -- No block count when a row with a limit has none (see aggregate.sql).
    CASE WHEN COUNT(u.total_chain_blocks) = COUNT(u.total_blob_gas_limit)
      THEN SUM(u.total_chain_blocks) END AS total_chain_blocks,
    -- No range counts when a row with blobs has none (see aggregate.sql).
    CASE WHEN COUNT(u.total_blobs) = COUNT(u.total_blobs_usage_0_25)
      THEN SUM(u.total_blobs_usage_0_25) END AS total_blobs_usage_0_25,
    CASE WHEN COUNT(u.total_blobs) = COUNT(u.total_blobs_usage_25_50)
      THEN SUM(u.total_blobs_usage_25_50) END AS total_blobs_usage_25_50,
    CASE WHEN COUNT(u.total_blobs) = COUNT(u.total_blobs_usage_50_75)
      THEN SUM(u.total_blobs_usage_50_75) END AS total_blobs_usage_50_75,
    CASE WHEN COUNT(u.total_blobs) = COUNT(u.total_blobs_usage_75_100)
      THEN SUM(u.total_blobs_usage_75_100) END AS total_blobs_usage_75_100,
    -- The execution fees are NULL when one or more source rows are NULL.
    -- Dagster does not write a partial sum. See
    -- docs/adr/0002-null-execution-fees-for-incomplete-periods.md.
    CASE WHEN COUNT(u.total_execution_base_fee) = COUNT(*)
      THEN SUM(u.total_execution_base_fee)
    END                                     AS total_execution_base_fee,
    CASE WHEN COUNT(u.total_priority_fee) = COUNT(*)
      THEN SUM(u.total_priority_fee)
    END                                     AS total_priority_fee,
    CASE WHEN COUNT(u.total_execution_base_fee) = COUNT(*)
      THEN SUM(u.total_execution_base_fee_usd)
    END                                     AS total_execution_base_fee_usd,
    CASE WHEN COUNT(u.total_priority_fee) = COUNT(*)
      THEN SUM(u.total_priority_fee_usd)
    END                                     AS total_priority_fee_usd,

    -- Block range
    MIN(u.first_block_number)               AS first_block_number,
    MAX(u.last_block_number)                AS last_block_number,
    MIN(u.first_slot)                       AS first_slot,
    MAX(u.last_slot)                        AS last_slot,
    MIN(u.first_epoch)                      AS first_epoch,
    MAX(u.last_epoch)                       AS last_epoch,
    MIN(u.first_block_timestamp)            AS first_block_timestamp,
    MAX(u.last_block_timestamp)             AS last_block_timestamp
  FROM unioned u
  GROUP BY u.category, u.rollup
)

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
  total_unique_receivers,
  total_unique_senders,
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
  category, rollup,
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
  total_blobs, total_blob_size,
  total_blob_usage_size,
  total_transactions,
  total_unique_blobs,
  total_unique_receivers,
  total_unique_senders,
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

  now()
FROM aggregated
ON CONFLICT (category, rollup)
DO UPDATE SET
  total_blob_base_fee = EXCLUDED.total_blob_base_fee,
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

  total_blob_as_calldata_fee = EXCLUDED.total_blob_as_calldata_fee,
  total_blob_as_calldata_gas_used = EXCLUDED.total_blob_as_calldata_gas_used,
  total_blob_as_calldata_max_fee = EXCLUDED.total_blob_as_calldata_max_fee,
  total_blob_gas_used = EXCLUDED.total_blob_gas_used,
  total_blob_max_fee = EXCLUDED.total_blob_max_fee,
  total_blobs = EXCLUDED.total_blobs,
  total_blob_size = EXCLUDED.total_blob_size,
  total_blob_usage_size = EXCLUDED.total_blob_usage_size,
  total_transactions = EXCLUDED.total_transactions,
  total_unique_blobs = EXCLUDED.total_unique_blobs,
  total_unique_receivers = EXCLUDED.total_unique_receivers,
  total_unique_senders = EXCLUDED.total_unique_senders,
  total_max_blob_gas_fee = EXCLUDED.total_max_blob_gas_fee,
  total_blob_base_fee_usd = EXCLUDED.total_blob_base_fee_usd,
  total_blob_as_calldata_fee_usd = EXCLUDED.total_blob_as_calldata_fee_usd,
  total_blob_max_fee_usd = EXCLUDED.total_blob_max_fee_usd,
  total_usd_priced_transactions = EXCLUDED.total_usd_priced_transactions,
  total_blob_gas_limit = EXCLUDED.total_blob_gas_limit,
  total_blob_gas_target = EXCLUDED.total_blob_gas_target,
  total_chain_blocks = EXCLUDED.total_chain_blocks,
  total_blobs_usage_0_25 = EXCLUDED.total_blobs_usage_0_25,
  total_blobs_usage_25_50 = EXCLUDED.total_blobs_usage_25_50,
  total_blobs_usage_50_75 = EXCLUDED.total_blobs_usage_50_75,
  total_blobs_usage_75_100 = EXCLUDED.total_blobs_usage_75_100,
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

  updated_at = now();
