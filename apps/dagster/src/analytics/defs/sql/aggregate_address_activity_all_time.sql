-- The address activity of all_time_metrics (see
-- docs/specs/network-address-metrics.md). It updates the rows that
-- aggregate_all_time.sql inserted before it, in the same transaction.
--
-- The roles of each address come from address_all_time_metrics (the closed
-- days until aggregated_until) and from the rows of address_daily_metrics
-- after aggregated_until, the same as the API. Thus the current day is
-- included, the same as in the other all-time metrics. Since the start, each
-- active address is also new and in the total. The churned values are NULL.
WITH aggregated AS (
  SELECT MAX(aggregated_until) AS until FROM address_all_time_metrics
),

roles AS (
  SELECT
    r.address,
    SUM(r.sent_total_transactions) > 0                               AS is_sender,
    SUM(r.received_total_transactions) > SUM(r.self_total_transactions)
                                                                     AS is_receiver
  FROM (
    SELECT a.address, a.sent_total_transactions, a.received_total_transactions,
      a.self_total_transactions
    FROM address_all_time_metrics a

    UNION ALL

    SELECT d.address, d.sent_total_transactions, d.received_total_transactions,
      d.self_total_transactions
    FROM address_daily_metrics d
      CROSS JOIN aggregated g
    WHERE g.until IS NULL OR d.period_start > g.until
  ) r
  GROUP BY r.address
),

flagged AS (
  SELECT
    CASE WHEN a.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END
      AS category,
    a.rollup,
    r.is_sender,
    r.is_receiver
  FROM roles r
    JOIN address a ON a.address = r.address
),

global_values AS (
  SELECT
    NULL::category                                    AS category,
    NULL::rollup                                      AS rollup,
    COUNT(*) FILTER (WHERE is_sender)                 AS active_senders,
    COUNT(*) FILTER (WHERE is_receiver)               AS active_receivers,
    COUNT(*)                                          AS active_addresses,
    COUNT(*) FILTER (WHERE is_sender)                 AS new_senders,
    COUNT(*) FILTER (WHERE is_receiver)               AS new_receivers,
    COUNT(*)                                          AS new_addresses,
    COUNT(*) FILTER (WHERE is_sender)                 AS senders,
    COUNT(*) FILTER (WHERE is_receiver)               AS receivers,
    COUNT(*)                                          AS addresses,
    COUNT(DISTINCT rollup) FILTER (WHERE is_sender)   AS active_rollups
  FROM flagged
),

-- The category and the rollup rows have only the active senders, the new
-- senders and the new addresses.
dimension_values AS (
  SELECT
    category,
    rollup,
    COUNT(*) FILTER (WHERE is_sender)  AS active_senders,
    NULL::BIGINT                       AS active_receivers,
    NULL::BIGINT                       AS active_addresses,
    COUNT(*) FILTER (WHERE is_sender)  AS new_senders,
    NULL::BIGINT                       AS new_receivers,
    COUNT(*)                           AS new_addresses,
    NULL::BIGINT                       AS senders,
    NULL::BIGINT                       AS receivers,
    NULL::BIGINT                       AS addresses,
    NULL::BIGINT                       AS active_rollups
  FROM flagged
  GROUP BY GROUPING SETS ((category), (rollup))
  HAVING NOT (GROUPING(rollup) = 0 AND rollup IS NULL)
),

activity AS (
  SELECT * FROM global_values
  UNION ALL
  SELECT * FROM dimension_values
)

UPDATE all_time_metrics t SET
  total_active_senders = v.active_senders,
  total_active_receivers = v.active_receivers,
  total_active_addresses = v.active_addresses,
  total_unique_senders = v.new_senders,
  total_unique_receivers = v.new_receivers,
  total_new_addresses = v.new_addresses,
  total_churned_senders = NULL,
  total_churned_receivers = NULL,
  total_churned_addresses = NULL,
  total_senders = v.senders,
  total_receivers = v.receivers,
  total_addresses = v.addresses,
  total_active_rollups = v.active_rollups,
  updated_at = now()
FROM activity v
WHERE t.category IS NOT DISTINCT FROM v.category
  AND t.rollup IS NOT DISTINCT FROM v.rollup
