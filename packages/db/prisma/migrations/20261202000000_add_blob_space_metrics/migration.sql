-- Add the blob space utilization and the blob usage size distribution to the
-- metrics tables.
--
-- total_blob_gas_limit and total_blob_gas_target are global-only metrics, the
-- same as total_blocks. Only the row without a category and a rollup has
-- values. Each one is the blob gas limit (or target) of each block of
-- the period, added together. Dagster calculates them from the forks of the
-- chain and the block time boundaries (see apps/dagster). They are NULL when
-- Dagster does not know the forks of the chain.
--
-- blob_space_utilization and blob_space_target_utilization are stored
-- generated columns: the blob gas used divided by the limit (or the target).
--
-- The total_blobs_usage_* columns are dimensional metrics. Each one is the
-- number of blobs whose usage size is in one range of the blob size. The
-- ranges are [0%, 25%), [25%, 50%), [50%, 75%) and [75%, 100%].
--
-- The counter columns are nullable and have no default. They are NULL until
-- Dagster aggregates their partitions again.

-- Prisma does not put a migration in a transaction. This migration uses one
-- transaction, so that a failure does not keep a part of the changes. The lock
-- timeout stops the migration if a writer holds a lock on a metrics table for
-- too long.
BEGIN;

SET LOCAL lock_timeout = '10s';

-- all_time_metrics
ALTER TABLE "all_time_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

-- hourly_metrics
ALTER TABLE "hourly_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

-- daily_metrics
ALTER TABLE "daily_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

-- weekly_metrics
ALTER TABLE "weekly_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

-- monthly_metrics
ALTER TABLE "monthly_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

-- yearly_metrics
ALTER TABLE "yearly_metrics"
    ADD COLUMN "total_blob_gas_limit" DECIMAL(100,0),
    ADD COLUMN "total_blob_gas_target" DECIMAL(100,0),
    ADD COLUMN "total_blobs_usage_0_25" INTEGER,
    ADD COLUMN "total_blobs_usage_25_50" INTEGER,
    ADD COLUMN "total_blobs_usage_50_75" INTEGER,
    ADD COLUMN "total_blobs_usage_75_100" INTEGER,
    ADD COLUMN "blob_space_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_limit", 0))::DOUBLE PRECISION) STORED,
    ADD COLUMN "blob_space_target_utilization" DOUBLE PRECISION GENERATED ALWAYS AS (("total_blob_gas_used"::NUMERIC / NULLIF("total_blob_gas_target", 0))::DOUBLE PRECISION) STORED;

COMMIT;
