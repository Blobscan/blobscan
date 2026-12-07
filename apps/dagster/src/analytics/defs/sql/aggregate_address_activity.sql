-- The address activity of each {{trunc}} of the [:from, :to) window (see
-- docs/specs/network-address-metrics.md). It reads {{source_table}}, the
-- address metrics of the same level, and updates the rows of {{target_table}}
-- that the network SQL of the level inserted before it, in the same
-- transaction.
--
-- One address row exists for each address and period with a transaction, so
-- a count of rows is a distinct count of addresses. An address is:
-- - an active sender when it sent a transaction in the period,
-- - an active receiver when it received a transaction that is not a
--   self-send. Thus a self-sender is not a receiver.
-- - new in a role when it has no active row of that role in an earlier period.
--
-- The earlier periods are the days of address_daily_metrics before the day of
-- the window, plus the rows of {{source_table}} of that day before the window.
-- The second part has rows only at the hour level: at the other levels, a
-- period starts at midnight.
--
-- The category and the rollup of an address come from address.rollup, the
-- same as the sender rollup of aggregate_tx_hourly.sql.
WITH window_rows AS (
  -- The rows of the window and of the period before it (for the churned
  -- addresses).
  SELECT
    s.period_start::TIMESTAMP                                AS period_start,
    s.address,
    s.sent_total_transactions > 0                            AS is_sender,
    s.received_total_transactions > s.self_total_transactions AS is_receiver,
    a.rollup
  FROM {{source_table}} s
    JOIN address a ON a.address = s.address
  WHERE s.period_start >= (:from)::TIMESTAMP - INTERVAL '1 {{trunc}}'
    AND s.period_start < (:to)::TIMESTAMP
),

current_rows AS (
  SELECT * FROM window_rows WHERE period_start >= (:from)::TIMESTAMP
),

-- The roles of each address before the window.
earlier AS (
  SELECT
    e.address,
    BOOL_OR(e.sent_total_transactions > 0)                              AS was_sender,
    BOOL_OR(e.received_total_transactions > e.self_total_transactions)  AS was_receiver
  FROM (
    SELECT d.address, d.sent_total_transactions, d.received_total_transactions,
      d.self_total_transactions
    FROM address_daily_metrics d
    WHERE d.period_start < DATE_TRUNC('day', (:from)::TIMESTAMP)

    UNION ALL

    SELECT s.address, s.sent_total_transactions, s.received_total_transactions,
      s.self_total_transactions
    FROM {{source_table}} s
    WHERE s.period_start >= DATE_TRUNC('day', (:from)::TIMESTAMP)
      AND s.period_start < (:from)::TIMESTAMP
  ) e
  GROUP BY e.address
),

earlier_totals AS (
  SELECT
    COUNT(*) FILTER (WHERE was_sender)    AS senders,
    COUNT(*) FILTER (WHERE was_receiver)  AS receivers,
    COUNT(*)                              AS addresses
  FROM earlier
),

-- The first period of each role in the window.
firsts AS (
  SELECT
    address,
    MIN(period_start) FILTER (WHERE is_sender)    AS first_sent,
    MIN(period_start) FILTER (WHERE is_receiver)  AS first_received,
    MIN(period_start)                             AS first_any
  FROM current_rows
  GROUP BY address
),

flagged AS (
  SELECT
    c.period_start,
    CASE WHEN c.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END
      AS category,
    c.rollup,
    c.is_sender,
    c.is_receiver,
    c.is_sender AND c.period_start = f.first_sent
      AND NOT COALESCE(e.was_sender, FALSE)                  AS is_new_sender,
    c.is_receiver AND c.period_start = f.first_received
      AND NOT COALESCE(e.was_receiver, FALSE)                AS is_new_receiver,
    c.period_start = f.first_any AND e.address IS NULL       AS is_new_address
  FROM current_rows c
    JOIN firsts f ON f.address = c.address
    LEFT JOIN earlier e ON e.address = c.address
),

global_counts AS (
  SELECT
    period_start,
    COUNT(*) FILTER (WHERE is_sender)                  AS active_senders,
    COUNT(*) FILTER (WHERE is_receiver)                AS active_receivers,
    COUNT(*) FILTER (WHERE is_sender OR is_receiver)   AS active_addresses,
    COUNT(*) FILTER (WHERE is_new_sender)              AS new_senders,
    COUNT(*) FILTER (WHERE is_new_receiver)            AS new_receivers,
    COUNT(*) FILTER (WHERE is_new_address)             AS new_addresses,
    COUNT(DISTINCT rollup) FILTER (WHERE is_sender)    AS active_rollups
  FROM flagged
  GROUP BY period_start
),

-- The addresses of the period before, that have no row of the same role in
-- the period.
churned AS (
  SELECT
    p.period_start + INTERVAL '1 {{trunc}}'                                  AS period_start,
    COUNT(*) FILTER (WHERE p.is_sender AND NOT COALESCE(n.is_sender, FALSE))     AS senders,
    COUNT(*) FILTER (WHERE p.is_receiver AND NOT COALESCE(n.is_receiver, FALSE)) AS receivers,
    COUNT(*) FILTER (WHERE n.address IS NULL)                                AS addresses
  FROM window_rows p
    LEFT JOIN window_rows n
      ON n.address = p.address
      AND n.period_start = p.period_start + INTERVAL '1 {{trunc}}'
  WHERE p.period_start + INTERVAL '1 {{trunc}}' >= (:from)::TIMESTAMP
    AND p.period_start + INTERVAL '1 {{trunc}}' < (:to)::TIMESTAMP
  GROUP BY 1
),

global_values AS (
  SELECT
    g.period_start,
    NULL::category  AS category,
    NULL::rollup    AS rollup,
    g.active_senders,
    g.active_receivers,
    g.active_addresses,
    g.new_senders,
    g.new_receivers,
    g.new_addresses,
    -- The churned addresses are not known until the period ends. At the hour
    -- level they are not calculated: an address that posts less often than
    -- each hour would churn in most hours.
    CASE WHEN '{{trunc}}' <> 'hour'
      AND g.period_start + INTERVAL '1 {{trunc}}' <= now()::TIMESTAMP
      THEN COALESCE(ch.senders, 0) END                         AS churned_senders,
    CASE WHEN '{{trunc}}' <> 'hour'
      AND g.period_start + INTERVAL '1 {{trunc}}' <= now()::TIMESTAMP
      THEN COALESCE(ch.receivers, 0) END                       AS churned_receivers,
    CASE WHEN '{{trunc}}' <> 'hour'
      AND g.period_start + INTERVAL '1 {{trunc}}' <= now()::TIMESTAMP
      THEN COALESCE(ch.addresses, 0) END                       AS churned_addresses,
    t.senders + SUM(g.new_senders) OVER w                      AS senders,
    t.receivers + SUM(g.new_receivers) OVER w                  AS receivers,
    t.addresses + SUM(g.new_addresses) OVER w                  AS addresses,
    g.active_rollups
  FROM global_counts g
    CROSS JOIN earlier_totals t
    LEFT JOIN churned ch ON ch.period_start = g.period_start
  WINDOW w AS (ORDER BY g.period_start)
),

-- The category and the rollup rows have only the active senders, the new
-- senders and the new addresses.
dimension_values AS (
  SELECT
    period_start,
    category,
    rollup,
    COUNT(*) FILTER (WHERE is_sender)        AS active_senders,
    NULL::BIGINT                             AS active_receivers,
    NULL::BIGINT                             AS active_addresses,
    COUNT(*) FILTER (WHERE is_new_sender)    AS new_senders,
    NULL::BIGINT                             AS new_receivers,
    COUNT(*) FILTER (WHERE is_new_address)   AS new_addresses,
    NULL::BIGINT                             AS churned_senders,
    NULL::BIGINT                             AS churned_receivers,
    NULL::BIGINT                             AS churned_addresses,
    NULL::BIGINT                             AS senders,
    NULL::BIGINT                             AS receivers,
    NULL::BIGINT                             AS addresses,
    NULL::BIGINT                             AS active_rollups
  FROM flagged
  GROUP BY GROUPING SETS ((period_start, category), (period_start, rollup))
  HAVING NOT (GROUPING(rollup) = 0 AND rollup IS NULL)
),

activity AS (
  SELECT * FROM global_values
  UNION ALL
  SELECT * FROM dimension_values
)

UPDATE {{target_table}} t SET
  total_active_senders = v.active_senders,
  total_active_receivers = v.active_receivers,
  total_active_addresses = v.active_addresses,
  total_unique_senders = v.new_senders,
  total_unique_receivers = v.new_receivers,
  total_new_addresses = v.new_addresses,
  total_churned_senders = v.churned_senders,
  total_churned_receivers = v.churned_receivers,
  total_churned_addresses = v.churned_addresses,
  total_senders = v.senders,
  total_receivers = v.receivers,
  total_addresses = v.addresses,
  total_active_rollups = v.active_rollups,
  updated_at = now()
FROM activity v
WHERE t.period_start = v.period_start
  AND t.category IS NOT DISTINCT FROM v.category
  AND t.rollup IS NOT DISTINCT FROM v.rollup
