-- The query reads the transactions and the blobs of the window with range
-- scans and joins them with hash joins. Do not join them by hash for each blob
-- row: blob and transaction are much larger than the shared buffers, so each
-- lookup by hash can read a page from disk. Postgres runs INSERT ... SELECT in
-- one process, so a week took 85 to 203 seconds with lookups by hash, and 5.6
-- to 9.9 seconds with range scans (measured on staging, 2026-12-08).
WITH tx_blobs AS MATERIALIZED (
  SELECT
    bl_tx.blob_hash,
    bl_tx.tx_hash,
    bl_tx.block_number,
    bl_tx.block_timestamp
  FROM blobs_on_transactions bl_tx
  WHERE bl_tx.block_timestamp >= :from AND bl_tx.block_timestamp < :to
    AND NOT EXISTS (
      SELECT 1 FROM transaction_fork tx_f
      WHERE tx_f.block_hash = bl_tx.block_hash AND tx_f.hash = bl_tx.tx_hash
    )
),
-- A transaction has the block timestamp of its blobs, so the transactions of
-- the window are the transactions of tx_blobs. The indexer writes the two
-- timestamps from the same block in one database transaction. For the rows
-- that are older than the two columns, the migrations copied the timestamp
-- from block to transaction, and from transaction to blobs_on_transactions.
window_txs AS (
  SELECT tx.hash, tx.from_id
  FROM transaction tx
  WHERE tx.block_timestamp >= :from AND tx.block_timestamp < :to
),
window_block_range AS (
  SELECT MIN(block_number) AS first_block, MAX(block_number) AS last_block
  FROM tx_blobs
),
-- Most blobs of the window were first seen in the window. Read them by their
-- first block number.
new_blobs AS MATERIALIZED (
  SELECT b.versioned_hash, b.first_block_number, b.size, b.usage_size
  FROM blob b
    CROSS JOIN window_block_range r
  WHERE b.first_block_number BETWEEN r.first_block AND r.last_block
),
-- A blob that was first seen before the window is not in new_blobs. There are
-- only a few, so read them by hash. Keep this lookup in its own CTE: in a
-- LATERAL join, Postgres did the lookup for all the blob rows.
old_blob_hashes AS MATERIALIZED (
  SELECT DISTINCT tb.blob_hash
  FROM tx_blobs tb
    LEFT JOIN new_blobs nb ON nb.versioned_hash = tb.blob_hash
  WHERE nb.versioned_hash IS NULL
),
window_blobs AS (
  SELECT nb.versioned_hash, nb.first_block_number, nb.size, nb.usage_size
  FROM new_blobs nb
  UNION ALL
  SELECT b.versioned_hash, b.first_block_number, b.size, b.usage_size
  FROM blob b
    JOIN old_blob_hashes o ON o.blob_hash = b.versioned_hash
),
base AS (
  SELECT
    DATE_TRUNC('hour', tb.block_timestamp) AS period_start,
    CASE WHEN f.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END AS category,
    f.rollup,
    tb.blob_hash,
    tb.block_number,
    wb.first_block_number,
    wb.size,
    wb.usage_size
  FROM tx_blobs tb
    JOIN window_blobs wb ON wb.versioned_hash = tb.blob_hash
    JOIN window_txs tx ON tx.hash = tb.tx_hash
    JOIN address f ON f.address = tx.from_id
)
INSERT INTO hourly_metrics (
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
  total_blobs_usage_75_100,

  updated_at
)
SELECT
  period_start,
  category,
  rollup,

  COUNT(blob_hash)::INT AS total_blobs,
  COUNT(
    DISTINCT CASE
      WHEN first_block_number = block_number THEN blob_hash
    END
  ) AS total_unique_blobs,
  COALESCE(SUM(size), 0) AS total_blob_size,
  COALESCE(SUM(usage_size), 0) AS total_blob_usage_size,
  -- The usage size distribution. Each blob is in the range of its usage size
  -- divided by its size. A full blob (100%) is in the last range. The
  -- integer arithmetic gives no rounding error at the range limits.
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 < size
  )::INT AS total_blobs_usage_0_25,
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 >= size AND usage_size * 4 < size * 2
  )::INT AS total_blobs_usage_25_50,
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 >= size * 2 AND usage_size * 4 < size * 3
  )::INT AS total_blobs_usage_50_75,
  COUNT(blob_hash) FILTER (
    WHERE usage_size * 4 >= size * 3
  )::INT AS total_blobs_usage_75_100,

  now()
FROM base
GROUP BY GROUPING SETS (
  (period_start, category),
  (period_start, rollup),
  (period_start)
)
HAVING NOT (
  GROUPING(rollup) = 0 AND
  rollup IS NULL
)
ON CONFLICT (period_start, category, rollup) DO UPDATE SET
  total_blobs = EXCLUDED.total_blobs,
  total_unique_blobs = EXCLUDED.total_unique_blobs,
  total_blob_size = EXCLUDED.total_blob_size,
  total_blob_usage_size = EXCLUDED.total_blob_usage_size,
  total_blobs_usage_0_25 = EXCLUDED.total_blobs_usage_0_25,
  total_blobs_usage_25_50 = EXCLUDED.total_blobs_usage_25_50,
  total_blobs_usage_50_75 = EXCLUDED.total_blobs_usage_50_75,
  total_blobs_usage_75_100 = EXCLUDED.total_blobs_usage_75_100,

  updated_at = now()
