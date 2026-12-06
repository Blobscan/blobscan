-- Add the time of each maximum and minimum value to the metrics tables. The
-- max_blob_gas_price_at and min_blob_gas_price_at columns get the timestamp of
-- the block with the maximum or minimum blob gas price. The max_eth_price_at
-- and min_eth_price_at columns get the timestamp of the eth_usd_price row with
-- the maximum or minimum price. When many rows have the same value, the column
-- gets the earliest time. Only the global row (no category and no rollup) gets
-- these times, the same as the maximum and minimum values.
--
-- The new columns are nullable and have no default. Thus, Postgres does not
-- rewrite the tables.
--
-- Backfill: the columns stay NULL until Dagster aggregates their partitions
-- again. Backfill hourly_metrics for all the partitions, as for the initial
-- backfill (see apps/dagster/docs/operations.md). Dagster then aggregates the
-- daily, weekly, monthly and yearly levels, and the all_time_metrics schedule
-- refreshes all_time_metrics. Each run replaces the rows of its window, so the
-- backfill does not change the other columns.

-- all_time_metrics
ALTER TABLE "all_time_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);

-- hourly_metrics
ALTER TABLE "hourly_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);

-- daily_metrics
ALTER TABLE "daily_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);

-- weekly_metrics
ALTER TABLE "weekly_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);

-- monthly_metrics
ALTER TABLE "monthly_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);

-- yearly_metrics
ALTER TABLE "yearly_metrics"
    ADD COLUMN "max_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "min_blob_gas_price_at" TIMESTAMP(3),
    ADD COLUMN "max_eth_price_at" TIMESTAMP(3),
    ADD COLUMN "min_eth_price_at" TIMESTAMP(3);
