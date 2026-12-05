-- The full hours of the window with a block time boundary at their start and
-- at their end. The indexer sends the boundary at the end of an hour only
-- after it processed all the slots of the hour. Thus the two boundaries show
-- that the hour has all its transactions.
--
-- The SQL that includes this part must have an hour_window CTE with the
-- window_start and window_end columns, as UTC timestamps.
SELECT start_b.boundary_time AS period_start
FROM hour_window w
  JOIN block_time_boundary start_b
    ON start_b.boundary_time >= w.window_start
  JOIN block_time_boundary end_b
    ON end_b.boundary_time = start_b.boundary_time + INTERVAL '1 hour'
    AND end_b.boundary_time <= w.window_end
WHERE start_b.boundary_time = DATE_TRUNC('hour', start_b.boundary_time)
