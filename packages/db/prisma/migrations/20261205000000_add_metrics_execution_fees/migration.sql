-- Add the execution fee counters to the metrics tables. The columns are NULL
-- until Dagster aggregates their partitions again. They are also NULL for a
-- row when one or more of its transactions have no execution fee data (gas
-- used, effective gas price or block base fee). See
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
