-- The address activity of all_time_metrics (see
-- docs/specs/network-address-metrics.md). It updates the rows that
-- aggregate_all_time.sql inserted before it, in the same transaction.
--
-- The roles of each address come from address_all_time_metrics (the closed
-- days until aggregated_until) and from the rows of address_daily_metrics
-- after aggregated_until. Thus the current day is included, the same as in
-- the other all-time metrics. stats.getAddressActivity reads the result for
-- the All time frame. The churned values are NULL.
WITH aggregated AS (
  SELECT MAX(aggregated_until) AS until FROM address_all_time_metrics
),

-- The roles of the addresses in the daily rows after aggregated_until. These
-- are the rows of one or two days.
recent AS (
  SELECT
    d.address,
    BOOL_OR(d.is_sender)    AS is_sender,
    BOOL_OR(d.is_receiver)  AS is_receiver
  FROM address_daily_metrics d
    CROSS JOIN aggregated g
  WHERE g.until IS NULL OR d.period_start > g.until
  GROUP BY d.address
),

-- The roles that a recent address adds to the counts of the all-time rows. An
-- address adds a role only when its all-time row does not have that role. It
-- adds to the addresses only when it has no all-time row. The all-time rows
-- are unique for each address, thus the counts need no GROUP BY of all the
-- addresses.
added AS (
  SELECT
    r.address,
    r.is_sender AND a.is_sender IS NOT TRUE      AS is_new_sender,
    r.is_receiver AND a.is_receiver IS NOT TRUE  AS is_new_receiver,
    a.address IS NULL                            AS is_new_address
  FROM recent r
    LEFT JOIN address_all_time_metrics a ON a.address = r.address
),

totals AS (
  SELECT
    t.senders + n.senders      AS senders,
    t.receivers + n.receivers  AS receivers,
    t.addresses + n.addresses  AS addresses
  FROM (
    SELECT
      COUNT(*) FILTER (WHERE is_sender)    AS senders,
      COUNT(*) FILTER (WHERE is_receiver)  AS receivers,
      COUNT(*)                             AS addresses
    FROM address_all_time_metrics
  ) t
    CROSS JOIN (
      SELECT
        COUNT(*) FILTER (WHERE is_new_sender)    AS senders,
        COUNT(*) FILTER (WHERE is_new_receiver)  AS receivers,
        COUNT(*) FILTER (WHERE is_new_address)   AS addresses
      FROM added
    ) n
),

-- Each sender one time: the all-time senders, and the recent senders that are
-- not all-time senders. Only the senders need the rollup of the address.
senders AS (
  SELECT
    CASE WHEN ad.rollup IS NOT NULL THEN 'rollup'::category ELSE 'other'::category END
      AS category,
    ad.rollup
  FROM (
    SELECT address FROM address_all_time_metrics WHERE is_sender
    UNION ALL
    SELECT address FROM added WHERE is_new_sender
  ) s
    JOIN address ad ON ad.address = s.address
),

-- The category and the rollup rows have only the active senders, the new
-- senders and the new addresses. They count only the senders, the same as
-- aggregate_address_activity.sql. Each of these rows comes from transactions,
-- thus it has at least one sender.
dimension_values AS (
  SELECT
    category,
    rollup,
    COUNT(*)      AS active_senders,
    NULL::BIGINT  AS active_receivers,
    NULL::BIGINT  AS active_addresses,
    COUNT(*)      AS new_senders,
    NULL::BIGINT  AS new_receivers,
    COUNT(*)      AS new_addresses,
    NULL::BIGINT  AS senders,
    NULL::BIGINT  AS receivers,
    NULL::BIGINT  AS addresses,
    NULL::BIGINT  AS active_rollups
  FROM senders
  GROUP BY GROUPING SETS ((category), (rollup))
  HAVING NOT (GROUPING(rollup) = 0 AND rollup IS NULL)
),

-- Since the start, each active address is also new and in the total. The
-- active rollups are the rollup rows, because each one has a sender.
global_values AS (
  SELECT
    NULL::category  AS category,
    NULL::rollup    AS rollup,
    t.senders       AS active_senders,
    t.receivers     AS active_receivers,
    t.addresses     AS active_addresses,
    t.senders       AS new_senders,
    t.receivers     AS new_receivers,
    t.addresses     AS new_addresses,
    t.senders,
    t.receivers,
    t.addresses,
    (SELECT COUNT(*) FROM dimension_values WHERE rollup IS NOT NULL)
                    AS active_rollups
  FROM totals t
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
