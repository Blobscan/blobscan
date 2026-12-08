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

-- The roles of an address row. They are generated, so Dagster and the API use
-- one definition: a sender sent a transaction, and a receiver received a
-- transaction that is not a self-send. Thus a self-sender is not a receiver.

-- address_hourly_metrics
ALTER TABLE "address_hourly_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- address_daily_metrics
ALTER TABLE "address_daily_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- address_weekly_metrics
ALTER TABLE "address_weekly_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- address_monthly_metrics
ALTER TABLE "address_monthly_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- address_yearly_metrics
ALTER TABLE "address_yearly_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- address_all_time_metrics
ALTER TABLE "address_all_time_metrics"
    ADD COLUMN "is_sender" BOOLEAN NOT NULL GENERATED ALWAYS AS ("sent_total_transactions" > 0) STORED,
    ADD COLUMN "is_receiver" BOOLEAN NOT NULL GENERATED ALWAYS AS ("received_total_transactions" > "self_total_transactions") STORED;

-- The time of the first received transaction that is not a self-send.
-- received_first_block_timestamp counts a self-send, so it cannot tell when
-- an address became a receiver. The network address activity reads the
-- all-time value to find the earlier receivers. NULL until Dagster
-- aggregates the address metrics again.
ALTER TABLE "address_hourly_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
ALTER TABLE "address_daily_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
ALTER TABLE "address_weekly_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
ALTER TABLE "address_monthly_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
ALTER TABLE "address_yearly_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
ALTER TABLE "address_all_time_metrics" ADD COLUMN "received_first_non_self_block_timestamp" TIMESTAMP(3);
