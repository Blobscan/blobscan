-- Add the execution fee counters to the metrics tables. The columns are NULL
-- until Dagster aggregates their partitions again. They are also NULL for a
-- row when one or more of its transactions have no execution fee data (gas
-- used, effective gas price or base fee per gas of the block). See
-- docs/adr/0002-null-execution-fees-for-incomplete-periods.md.

-- all_time_metrics
ALTER TABLE "all_time_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- hourly_metrics
ALTER TABLE "hourly_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- daily_metrics
ALTER TABLE "daily_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- weekly_metrics
ALTER TABLE "weekly_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- monthly_metrics
ALTER TABLE "monthly_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- yearly_metrics
ALTER TABLE "yearly_metrics"
    ADD COLUMN "total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "total_priority_fee_usd" DOUBLE PRECISION;

-- A row with no blob transactions has execution fees of 0, not NULL. Before
-- this migration, the ETH price aggregation added global hourly rows with no
-- transaction counters. A NULL fee in these rows makes the day, the month and
-- all time NULL. Dagster does not change the fees of these rows again, so set
-- them here. The USD execution fees stay NULL, as Dagster writes them.
UPDATE "all_time_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;

UPDATE "hourly_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;

UPDATE "daily_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;

UPDATE "weekly_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;

UPDATE "monthly_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;

UPDATE "yearly_metrics"
SET "total_execution_base_fee" = 0, "total_priority_fee" = 0
WHERE COALESCE("total_transactions", 0) = 0;
