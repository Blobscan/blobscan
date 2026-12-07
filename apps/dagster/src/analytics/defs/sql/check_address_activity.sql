-- The global daily rows of [:from, :to) whose address activity does not agree
-- (see docs/specs/network-address-metrics.md):
-- - the active addresses are between the larger role and the sum of the
--   roles,
-- - each new value is at most the active value of its role,
-- - each total is the total of the day before plus the new value. The day
--   before is the last earlier row with address activity, because a day
--   without a row has no new addresses.
-- The rows without address activity (not aggregated again since the columns
-- were added) are not compared.
WITH days AS (
  SELECT
    period_start,
    total_active_senders,
    total_active_receivers,
    total_active_addresses,
    total_unique_senders,
    total_unique_receivers,
    total_new_addresses,
    total_senders,
    total_receivers,
    total_addresses,
    LAG(total_senders) OVER w    AS previous_senders,
    LAG(total_receivers) OVER w  AS previous_receivers,
    LAG(total_addresses) OVER w  AS previous_addresses
  FROM daily_metrics
  WHERE category IS NULL
    AND rollup IS NULL
    AND period_start < :to
    AND total_active_addresses IS NOT NULL
  WINDOW w AS (ORDER BY period_start)
),

compared AS (
  SELECT
    period_start,
    ARRAY_REMOVE(ARRAY[
      CASE WHEN total_active_addresses
          < GREATEST(total_active_senders, total_active_receivers)
        OR total_active_addresses > total_active_senders + total_active_receivers
        THEN 'total_active_addresses' END,
      CASE WHEN total_unique_senders > total_active_senders
        THEN 'total_unique_senders' END,
      CASE WHEN total_unique_receivers > total_active_receivers
        THEN 'total_unique_receivers' END,
      CASE WHEN total_new_addresses > total_active_addresses
        THEN 'total_new_addresses' END,
      CASE WHEN total_senders <> COALESCE(previous_senders, 0) + total_unique_senders
        THEN 'total_senders' END,
      CASE WHEN total_receivers
          <> COALESCE(previous_receivers, 0) + total_unique_receivers
        THEN 'total_receivers' END,
      CASE WHEN total_addresses <> COALESCE(previous_addresses, 0) + total_new_addresses
        THEN 'total_addresses' END
    ], NULL) AS columns
  FROM days
  WHERE period_start >= :from
)

SELECT period_start::TIMESTAMP AS period_start, columns
FROM compared
WHERE CARDINALITY(columns) > 0
ORDER BY period_start
