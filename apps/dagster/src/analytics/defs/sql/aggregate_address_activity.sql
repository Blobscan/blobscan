-- The address activity of each {{trunc}} of the [:from, :to) window (see
-- docs/specs/network-address-metrics.md). It reads {{source_table}}, the
-- address metrics of the same level, and updates the rows of {{target_table}}
-- that the network SQL of the level inserted before it, in the same
-- transaction.
--
-- One address row exists for each address and period with a transaction, so
-- a count of rows is a distinct count of addresses. An address is:
-- - an active sender or receiver when its row has is_sender or is_receiver
--   (generated columns of the address tables). A self-sender is not a
--   receiver.
-- - new in a role when it has no active row of that role in an earlier period.
--
-- The earlier activity of an address comes from two parts:
-- - address_all_time_metrics: one row for each address, with the time of its
--   first sent transaction and of its first received transaction that is not
--   a self-send. These times are global, so they are correct also for a
--   window before aggregated_until.
-- - the address rows that are not in the all-time rows yet: the days of
--   address_daily_metrics after aggregated_until, plus the rows of
--   {{source_table}} of the day before and of the same day, before the window.
--   At the hour level, the hours of the day before make the result correct
--   also when Dagster has not updated the daily row of that day yet.
-- Thus the SQL does not read the full daily history.
--
-- The category and the rollup of an address come from address.rollup, the
-- same as the sender rollup of aggregate_tx_hourly.sql.
WITH window_rows AS (
  -- The rows of the window and of the period before it (for the churned
  -- addresses).
  SELECT
    s.period_start::TIMESTAMP                                AS period_start,
    s.address,
    s.is_sender,
    s.is_receiver,
    a.rollup
  FROM {{source_table}} s
    JOIN address a ON a.address = s.address
  WHERE s.period_start >= (:from)::TIMESTAMP - INTERVAL '1 {{trunc}}'
    AND s.period_start < (:to)::TIMESTAMP
),

current_rows AS (
  SELECT * FROM window_rows WHERE period_start >= (:from)::TIMESTAMP
),

aggregated AS (
  SELECT MAX(aggregated_until) AS until FROM address_all_time_metrics
),

-- The roles of the address rows before the window that are not in the
-- all-time rows. Without all-time rows, this is the full daily history.
recent AS (
  SELECT
    e.address,
    BOOL_OR(e.is_sender)    AS was_sender,
    BOOL_OR(e.is_receiver)  AS was_receiver
  FROM (
    SELECT d.address, d.is_sender, d.is_receiver
    FROM address_daily_metrics d
      CROSS JOIN aggregated g
    WHERE (g.until IS NULL OR d.period_start > g.until)
      AND d.period_start < DATE_TRUNC('day', (:from)::TIMESTAMP)

    UNION ALL

    SELECT s.address, s.is_sender, s.is_receiver
    FROM {{source_table}} s
    WHERE s.period_start >= DATE_TRUNC('day', (:from)::TIMESTAMP) - INTERVAL '1 day'
      AND s.period_start < (:from)::TIMESTAMP
  ) e
  GROUP BY e.address
),

-- The addresses before the window, for each role: the all-time rows with a
-- first time before the window, plus the recent addresses that are not in
-- them.
earlier_totals AS (
  SELECT
    t.senders + (
      SELECT COUNT(*) FROM recent r
      WHERE r.was_sender AND NOT EXISTS (
        SELECT 1 FROM address_all_time_metrics a
        WHERE a.address = r.address
          AND a.sent_first_block_timestamp < (:from)::TIMESTAMP
      )
    ) AS senders,
    t.receivers + (
      SELECT COUNT(*) FROM recent r
      WHERE r.was_receiver AND NOT EXISTS (
        SELECT 1 FROM address_all_time_metrics a
        WHERE a.address = r.address
          AND a.received_first_non_self_block_timestamp < (:from)::TIMESTAMP
      )
    ) AS receivers,
    t.addresses + (
      SELECT COUNT(*) FROM recent r
      WHERE NOT EXISTS (
        SELECT 1 FROM address_all_time_metrics a
        WHERE a.address = r.address
          AND (a.sent_first_block_timestamp < (:from)::TIMESTAMP
            OR a.received_first_non_self_block_timestamp < (:from)::TIMESTAMP)
      )
    ) AS addresses
  FROM (
    SELECT
      COUNT(*) FILTER (
        WHERE sent_first_block_timestamp < (:from)::TIMESTAMP
      ) AS senders,
      COUNT(*) FILTER (
        WHERE received_first_non_self_block_timestamp < (:from)::TIMESTAMP
      ) AS receivers,
      COUNT(*) FILTER (
        WHERE sent_first_block_timestamp < (:from)::TIMESTAMP
          OR received_first_non_self_block_timestamp < (:from)::TIMESTAMP
      ) AS addresses
    FROM address_all_time_metrics
  ) t
),

-- The roles of each address of the window before the window. The all-time
-- row is an index lookup by address.
earlier AS (
  SELECT
    w.address,
    COALESCE(a.sent_first_block_timestamp < (:from)::TIMESTAMP, FALSE)
      OR COALESCE(r.was_sender, FALSE)                              AS was_sender,
    COALESCE(a.received_first_non_self_block_timestamp < (:from)::TIMESTAMP, FALSE)
      OR COALESCE(r.was_receiver, FALSE)                            AS was_receiver
  FROM (SELECT DISTINCT address FROM current_rows) w
    LEFT JOIN address_all_time_metrics a ON a.address = w.address
    LEFT JOIN recent r ON r.address = w.address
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
      AND NOT e.was_sender                                   AS is_new_sender,
    c.is_receiver AND c.period_start = f.first_received
      AND NOT e.was_receiver                                 AS is_new_receiver,
    c.period_start = f.first_any
      AND NOT (e.was_sender OR e.was_receiver)               AS is_new_address
  FROM current_rows c
    JOIN firsts f ON f.address = c.address
    JOIN earlier e ON e.address = c.address
),

-- The periods of the window with a global row. A period can have a global row
-- and no address row, for example an hour without blob transactions. Such a
-- period has no active and no new addresses, its totals are the totals of the
-- period before it, and all the active addresses of the period before it are
-- churned.
periods AS (
  SELECT t.period_start::TIMESTAMP AS period_start
  FROM {{target_table}} t
  WHERE t.category IS NULL
    AND t.rollup IS NULL
    AND t.period_start >= (:from)::TIMESTAMP
    AND t.period_start < (:to)::TIMESTAMP
),

global_counts AS (
  SELECT
    p.period_start,
    -- The churned addresses are not known until the period ends. At the hour
    -- level they are not calculated: an address that posts less often than
    -- each hour would churn in most hours.
    '{{trunc}}' <> 'hour'
      AND p.period_start + INTERVAL '1 {{trunc}}' <= now()::TIMESTAMP AS has_churned,
    -- A period with no address row has one joined row of NULL values, which
    -- no filter counts.
    COUNT(*) FILTER (WHERE f.is_sender)                    AS active_senders,
    COUNT(*) FILTER (WHERE f.is_receiver)                  AS active_receivers,
    COUNT(*) FILTER (WHERE f.is_sender OR f.is_receiver)   AS active_addresses,
    COUNT(*) FILTER (WHERE f.is_new_sender)                AS new_senders,
    COUNT(*) FILTER (WHERE f.is_new_receiver)              AS new_receivers,
    COUNT(*) FILTER (WHERE f.is_new_address)               AS new_addresses,
    COUNT(DISTINCT f.rollup) FILTER (WHERE f.is_sender)    AS active_rollups
  FROM periods p
    LEFT JOIN flagged f ON f.period_start = p.period_start
  GROUP BY p.period_start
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
    CASE WHEN g.has_churned THEN COALESCE(ch.senders, 0) END    AS churned_senders,
    CASE WHEN g.has_churned THEN COALESCE(ch.receivers, 0) END  AS churned_receivers,
    CASE WHEN g.has_churned THEN COALESCE(ch.addresses, 0) END  AS churned_addresses,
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
-- senders and the new addresses. The category and the rollup of an address
-- are the ones of its transactions only when it sends. Thus these rows count
-- only the new addresses that sent in the period: the row of a sender always
-- exists, but an address that only received can have no row of its category.
-- The new addresses of these rows do not add up to the global row.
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
    COUNT(*) FILTER (WHERE is_new_address
      AND is_sender)                         AS new_addresses,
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
