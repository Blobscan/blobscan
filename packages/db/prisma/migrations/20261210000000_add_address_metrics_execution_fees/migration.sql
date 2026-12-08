-- Add the execution fee counters to the address metrics tables, for the sent
-- and the received role. The existing rows stay NULL until Dagster aggregates
-- their partitions again. A value is also NULL when one or more transactions
-- of the row and the role have no execution fee data (gas used, effective gas
-- price or base fee per gas of the block). See
-- docs/adr/0002-null-execution-fees-for-incomplete-periods.md.

-- address_hourly_metrics
ALTER TABLE "address_hourly_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;

-- address_daily_metrics
ALTER TABLE "address_daily_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;

-- address_weekly_metrics
ALTER TABLE "address_weekly_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;

-- address_monthly_metrics
ALTER TABLE "address_monthly_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;

-- address_yearly_metrics
ALTER TABLE "address_yearly_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;

-- address_all_time_metrics
ALTER TABLE "address_all_time_metrics"
    ADD COLUMN "sent_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "sent_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "sent_total_priority_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_execution_base_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_priority_fee" DECIMAL(100,0),
    ADD COLUMN "received_total_execution_base_fee_usd" DOUBLE PRECISION,
    ADD COLUMN "received_total_priority_fee_usd" DOUBLE PRECISION;
