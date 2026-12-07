# blobscan-dagster

## Getting started

### Installing dependencies

**Option 1: uv**

Ensure [`uv`](https://docs.astral.sh/uv/) is installed following their [official documentation](https://docs.astral.sh/uv/getting-started/installation/).

Create a virtual environment, and install the required dependencies using _sync_:

```bash
uv sync
```

Then, activate the virtual environment:

| OS | Command |
| --- | --- |
| MacOS | ```source .venv/bin/activate``` |
| Windows | ```.venv\Scripts\activate``` |

**Option 2: pip**

Install the python dependencies with [pip](https://pypi.org/project/pip/):

```bash
python3 -m venv .venv
```

Then activate the virtual environment:

| OS | Command |
| --- | --- |
| MacOS | ```source .venv/bin/activate``` |
| Windows | ```.venv\Scripts\activate``` |

Install the required dependencies:

```bash
pip install -e ".[dev]"
```

### Running Dagster

Start the Dagster UI web server:

```bash
dg dev
```

Open http://localhost:3000 in your browser to see the project.

## Metrics pipeline

The pipeline aggregates blob and transaction data into `hourly_metrics`, then
rolls it up into `daily_metrics`, `weekly_metrics`, `monthly_metrics`,
`yearly_metrics` and `all_time_metrics`.

- **`live_hourly_schedule`** refreshes the in-progress hour every 10 minutes.
  `hourly_catch_up_schedule` re-aggregates the last 3 hours at :05 to pick up
  late data and reorgs.
- **`metrics_late_data_sensor`** re-aggregates the older hours that the
  indexer changed after they were aggregated, for example after an outage of
  the indexer. See [Late data](docs/operations.md#late-data).
- **Rollup levels** (daily, weekly, monthly, yearly) are materialized by
  automation conditions when their upstream partitions are updated. This
  includes the in-progress period, so each live update of `hourly_metrics`
  cascades to daily, then weekly and monthly, then yearly, within about a
  minute.
- **`all_time_metrics_schedule`** fully refreshes `all_time_metrics` every 10
  minutes (at :05, :15, ...), after the cascade. It does not run from an
  automation condition, so a full refresh does not run once for each level.
  It is running by default.
- The other schedules are created stopped: enable them in the UI after
  deploying.
- Every run **replaces** the rows of its time window, so re-running a partition
  or backfilling a range after a SQL change is safe.
- The `*_usd` fee columns use the `eth_usd_price` row of the minute of each
  transaction's block, as the API does. A transaction with no price for its
  minute adds nothing, so the total is partial when minutes are missing, and
  `NULL` when no transaction in the group has a price.
  `total_usd_priced_transactions` counts the transactions that have a price.
  Divide a USD total by it, not by `total_transactions`. The price syncer must
  write one price each minute. Backfill `eth_usd_price` before you backfill
  the metrics.
- `total_blob_gas_limit` and `total_blob_gas_target` are the blob space of
  the network: the blob gas limit (or target) of each block of the period,
  with or without blobs, added together. A missed slot is not counted. The
  block count of an hour comes from the `block_time_boundary` rows that the indexer
  sends: the last block before each full hour and before each fork
  activation time. The values of an hour are `NULL` when a boundary that it
  needs is missing, for example before the indexer sent boundaries. An hour
  without its end boundary (the in-progress hour, or an hour that the indexer
  did not complete yet) needs its start boundary. Its blocks then go up to its
  last block with blobs: block numbers have no gaps, so the blocks without
  blobs before that block count too. The blob gas used after that block is
  zero, so the usage and the blob space cover the same blocks. A fork
  activation after that block is not used yet. When the end boundary comes,
  Dagster aggregates the hour again with all its blocks: the catch-up schedule
  does this for the last 3 hours, and the late-data sensor for older hours.
  Until then, the values of the hour are partial, and nothing in the row
  shows this. An hour whose end boundary never comes keeps these partial
  values. Dagster gets the blob limits of each fork from
  `chain_forks.json`, for the chain of `CHAIN_ID`. `packages/chains` makes
  this file: do not edit it. After a change to `packages/chains`, run
  `pnpm --filter @blobscan/chains export:chain-forks`. A test in
  `packages/chains` fails when the file is not up to date. For a chain that is
  not in `chain_forks.json`, the values are `NULL`. An hour without blob
  transactions gets a global row with zero usage and the blob space of its
  blocks, when it has a boundary at its start and at its end. The indexer
  sends the boundary at the end of an hour only after it processed all the
  slots of the hour, so the hour has all its transactions.
  Thus the daily and higher levels count the blob space of these hours too.
  Only the global row has values. `blob_space_utilization` and
  `blob_space_target_utilization` are generated columns: the blob gas used
  divided by these values.
- `total_chain_blocks` is the number of blocks of the period, with or without
  blobs. A missed slot is not counted. `total_blocks` counts only the blocks
  with blob transactions. Use `total_chain_blocks` as the divisor of a
  per-block value, for example the average blob gas limit of a block
  (`total_blob_gas_limit / total_chain_blocks`). Dagster calculates it from
  the same boundaries as `total_blob_gas_limit`, with the same rules: only the
  global row has a value, the in-progress hour counts its blocks up to its
  last block with blobs, and the value is `NULL` when a boundary that the
  hour needs is missing. It is also `NULL` for a chain that is not in
  `chain_forks.json`. Thus in each hour, the two values come from the same
  blocks. The daily and higher levels and the all-time row add the hours. A
  level is `NULL` when one of its hours has a blob gas limit but no block
  count, for example an hour from before this column was added. Thus
  `total_blob_gas_limit / total_chain_blocks` is always correct when it is not
  `NULL`. An hour with a missing boundary has no limit and no block count, so
  a level that contains it counts fewer blocks. The blob gas used of that hour
  is in the level, thus a per-block usage value (for example
  `total_blob_gas_used / total_chain_blocks`) is then too high, the same as
  `blob_space_utilization`. Rows from before this column was added are `NULL`.
  Backfill all the `hourly_metrics` partitions to fill them: the late-data
  sensor looks back only 30 days.
- The `total_blobs_usage_*` columns are the blob usage size distribution: the
  number of blobs whose usage size is in 0-25%, 25-50%, 50-75% or 75-100% of
  the blob size. A value at a limit goes in the higher range.
- The execution fee columns (`total_execution_base_fee`, `total_priority_fee`
  and their `*_usd` columns) are `NULL` for a row when one or more of its
  transactions have no execution fee data (gas used, effective gas price or
  base fee per gas of the block). The rollups and the all-time row follow the
  same rule: one
  `NULL` source row gives `NULL`. See
  `docs/adr/0002-null-execution-fees-for-incomplete-periods.md`. Run the
  transaction backfill (`pnpm --filter @blobscan/db backfill:transactions`)
  before you backfill the metrics. Then backfill all the `hourly_metrics`
  partitions: the late-data sensor looks back only 30 days.

### Address metrics

More assets store the metrics of each address (see
`docs/specs/address-metrics.md`). Each row has the `sent_*` values (the
address is `from`) and the `received_*` values (the address is `to`) of one
period.

- **`address_hourly_metrics`** follows each update of `hourly_metrics`, so the
  live and the catch-up schedules also update it. It keeps only the last 30
  days. A partition older than that does nothing and logs a warning, and
  `address_hourly_metrics_cleanup_schedule` deletes the older rows every day
  at 03:30 UTC. The cleanup schedule is running by default.
- **`address_daily_metrics`** follows `address_hourly_metrics`, but it reads
  the raw tables, not the hourly rows. Thus it can aggregate any day, also
  days older than 30 days.
- **`address_weekly_metrics`** and **`address_monthly_metrics`** come from the
  daily rows, and **`address_yearly_metrics`** comes from the monthly rows. They
  use the same automation condition as the network levels, so a re-run of an
  old day also updates its week, its month and its year.
- **`address_all_time_metrics`** is a full refresh from the closed periods: the
  closed years, the closed months of the current year and the closed days of
  the current month. It runs from an automation condition when a closed day,
  month or year is updated. `aggregated_until` is the last day that it
  includes. The API adds the daily rows after that day.

Asset checks compare the network metrics with the source tables, each rollup
level with the level it comes from, and the dimension rows of each hour with
their totals. A freshness check fails when the newest aggregated block is too
old. See [Checks](docs/operations.md#checks).

For backfills, reprocessing, checks, alerts and concurrency, see
[Operations](docs/operations.md). For the commands, see
[Command line](docs/commandline.md).

## Learn more

To learn more about this template and Dagster in general:

- [Dagster Documentation](https://docs.dagster.io/)
- [Dagster University](https://courses.dagster.io/)
- [Dagster Slack Community](https://dagster.io/slack)
