-- Add total_chain_blocks to the metrics tables.
--
-- total_chain_blocks is a global-only metric, the same as total_blob_gas_limit. Only
-- the row without a category and a rollup has a value. It is the number of
-- blocks of the period, with or without blobs. A slot with no block (a missed
-- slot) is not counted. total_blocks counts only the blocks with blob
-- transactions, thus it is not the divisor of a per-block blob gas limit or
-- target. total_chain_blocks is that divisor.
--
-- Dagster calculates it from the block time boundaries, with the same rules
-- as total_blob_gas_limit (see apps/dagster). The column is nullable and has
-- no default. It is NULL until Dagster aggregates its partitions again.

-- Prisma does not put a migration in a transaction. This migration uses one
-- transaction, so that a failure does not keep a part of the changes. The lock
-- timeout stops the migration if a writer holds a lock on a metrics table for
-- too long.
BEGIN;

SET LOCAL lock_timeout = '10s';

-- all_time_metrics
ALTER TABLE "all_time_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

-- hourly_metrics
ALTER TABLE "hourly_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

-- daily_metrics
ALTER TABLE "daily_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

-- weekly_metrics
ALTER TABLE "weekly_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

-- monthly_metrics
ALTER TABLE "monthly_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

-- yearly_metrics
ALTER TABLE "yearly_metrics"
    ADD COLUMN "total_chain_blocks" INTEGER;

COMMIT;
