WITH base AS (
  SELECT
    DATE_TRUNC('hour', bl_tx.block_timestamp) AS period_start,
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
  WHERE bl_tx.block_timestamp >= :from AND bl_tx.block_timestamp < :to
    AND NOT EXISTS (
      SELECT 1 FROM transaction_fork tx_f
      WHERE tx_f.block_hash = bl_tx.block_hash AND tx_f.hash = bl_tx.tx_hash
    )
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
