-- Add the address activity counters to the metrics tables (see
-- docs/specs/network-address-metrics.md). Dagster calculates them from the
-- address metrics tables. The columns are NULL until Dagster aggregates
-- their partitions again.

-- all_time_metrics
ALTER TABLE "all_time_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;

-- hourly_metrics
ALTER TABLE "hourly_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;

-- daily_metrics
ALTER TABLE "daily_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;

-- weekly_metrics
ALTER TABLE "weekly_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;

-- monthly_metrics
ALTER TABLE "monthly_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;

-- yearly_metrics
ALTER TABLE "yearly_metrics"
    ADD COLUMN "total_active_senders" INTEGER,
    ADD COLUMN "total_active_receivers" INTEGER,
    ADD COLUMN "total_active_addresses" INTEGER,
    ADD COLUMN "total_new_addresses" INTEGER,
    ADD COLUMN "total_churned_senders" INTEGER,
    ADD COLUMN "total_churned_receivers" INTEGER,
    ADD COLUMN "total_churned_addresses" INTEGER,
    ADD COLUMN "total_senders" INTEGER,
    ADD COLUMN "total_receivers" INTEGER,
    ADD COLUMN "total_addresses" INTEGER,
    ADD COLUMN "total_active_rollups" INTEGER;
