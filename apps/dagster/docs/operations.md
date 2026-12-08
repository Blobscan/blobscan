# Operations

How to backfill, reprocess and monitor the metrics pipeline. See the
[README](../README.md#metrics-pipeline) for an overview of the pipeline.

## Initial backfill

Partitions start at `DAGSTER_METRICS_START_DATE` or, if unset, at the Dencun
activation date of `CHAIN_ID` (mainnet: 2024-03-13 13:55 UTC). On a fresh
deployment, every partition from that date to now has to be backfilled once.

1. Check that the code location loads and `DATABASE_URL` points at the right
   database (**Deployment** → code location `dagster`).
2. Measure the cost of a run first: materialize a single recent
   `hourly_metrics` partition and look at its `query_ms` metadata.
3. Launch the backfill from the UI: **Assets** → select `hourly_metrics`,
   `daily_metrics`, `weekly_metrics`, `monthly_metrics`, `yearly_metrics` and
   `all_time_metrics` → **Materialize selected** → **All partitions** →
   **Launch backfill**. Dagster runs each level after its upstream partitions
   are done, so a single backfill covers the whole chain. The network levels
   read the address metrics for their address activity, and this backfill
   does not include the address assets. Thus the address activity columns
   are not correct until you do the steps of
   [Address metrics](#address-metrics) and of
   [Address activity of the network metrics](#address-activity-of-the-network-metrics).
4. Enable the schedules once the backfill has caught up to the current
   period. Starting them earlier also works: runs replace their window, so
   overlapping live and backfill runs don't corrupt data.

Each backfill run covers several partitions in a single query (the
`backfill_policy` of each asset), and at most 3 backfill runs execute at once
(`dagster.yaml`). For mainnet from Dencun to late 2026 (~950 days) that means
roughly:

| Asset | Partitions | Partitions per run | Runs |
| --- | --- | --- | --- |
| `hourly_metrics` | ~22,800 | 168 (1 week) | ~136 |
| `daily_metrics` | ~950 | 30 | ~32 |
| `weekly_metrics` | ~136 | 30 | ~5 |
| `monthly_metrics` | ~32 | 12 | ~3 |
| `yearly_metrics` | 3 | 1 | 3 |

`hourly_metrics` dominates: estimate the total as about
`136 × (query_ms of a 1-week run) / 3`. The rollup levels read the
already-aggregated tables and are cheap in comparison.

### Address metrics

Backfill the address metrics in this order. Each step can start when the step
before it is done:

1. `address_daily_metrics` for **all partitions**, and
   `address_hourly_metrics` for the **last 30 days** only. These two backfills
   do not depend on each other.
2. `address_weekly_metrics` and `address_monthly_metrics` for all partitions.
3. `address_yearly_metrics` for all partitions.
4. `address_all_time_metrics` one time. It also runs from its automation
   condition.

### Address activity of the network metrics

The network metrics read the address metrics for their address activity (see
the [README](../README.md#address-activity-of-the-network-metrics)). On a
deployment that already has the network metrics (also after the initial
backfill), fill the address activity columns after the address metrics
backfill:

1. Backfill the address metrics (see above), also `address_all_time_metrics`.
   This fills `received_first_non_self_block_timestamp`, which the address
   activity reads.
2. `daily_metrics` for **all partitions**. The automation conditions then run
   `weekly_metrics`, `monthly_metrics` and `yearly_metrics` again.
3. `hourly_metrics` for the **last 30 days**. The older hours keep `NULL` in
   the address activity columns, and the values of `total_unique_senders` and
   `total_unique_receivers` from before the change.
4. `all_time_metrics` one time, or wait for its schedule.

The other columns are calculated again from the same rows, so their values do
not change. A network level waits for the address level of the same period:
when an address partition is missing, the automation condition does not run
the network partition.

Avoid `dg launch --partition-range` for large ranges: it executes the whole
range in-process as a single run and a single query, without the backfill
policy or the concurrency limits.

## Reprocessing after a SQL change

Runs replace the rows of their window, so reprocessing is a backfill of the
affected range: select the changed asset and everything downstream of it, pick
the partition range, and launch the backfill. For example, a fix to
`aggregate_tx_hourly.sql` means backfilling `hourly_metrics` and all rollup
levels for the affected dates.

## Reprocessing after a rollup change

The hourly SQL reads `address.rollup` when it runs, and the metrics tables
store the rollup of each row. When the rollup of an existing address changes,
the metrics that were already aggregated keep the old attribution (usually
`other`) until they are aggregated again. This happens after a migration that
labels a new batcher, and also when the indexer runs with a new rollup
registry: its address upsert overwrites `address.rollup` with the rollup of the
registry.

Nothing detects these changes. After one of them, run the
`analytics.backfill_rollup_change` command to re-aggregate the affected
partitions. See [Command line](commandline.md#analyticsbackfill_rollup_change).

## Late data

The live and catch-up schedules aggregate each hour during its last 3 hours.
Data that the indexer writes later, for example after an outage of the
indexer, is aggregated by `metrics_late_data_sensor`:

- Every hour, it finds the hours of the last 30 days (before the 3 hours
  of the catch-up schedule) where the indexer wrote a transaction or a fork
  after `hourly_metrics` last aggregated the hour, or up to 5 minutes before
  it (a write can commit after the aggregation took its snapshot). An hour
  with transactions and no `hourly_metrics` rows counts too: that is what an
  outage of the indexer leaves. When a reorg makes a block canonical again,
  the indexer API bumps the `updated_at` of its transactions, so their hours
  count as changed.
- It waits until the indexer has not written to an hour for 15 minutes, so an
  indexer that is catching up does not start a run for each block.
- It starts one `hourly_metrics_job` run for each range of changed hours, at
  most one week per run (the backfill policy). The runs have the
  `blobscan/late_data` tag. The automation conditions of the rollup levels and
  of the address metrics then update the periods that contain these hours.
- It alerts once for each new range (`send_alert`). Dagster retries a failed
  run twice (the `dagster/max_retries` tag, with `run_retries` in
  `dagster.yaml`). After that, the sensor does not start it again for the same
  data: `metrics_run_failure_alert` reports it, and you can re-execute it from
  the UI.

The sensor is stopped by default: before the initial backfill, every hour is
missing. Enable it with the live schedules. For hours older than 30 days,
backfill them by hand.

The sensor only sees the late transactions and forks. It does not see:

- Late ETH/USD prices: after an outage of the price syncer, the USD fees of
  these hours stay partial or `NULL`. Backfill the hours after the prices are
  synced.
- Late `blob` or `blobs_on_transactions` rows: `blobs_on_transactions` has no
  `updated_at`. The indexer writes them with their transactions, so this only
  matters after a manual change.
- Changes of the category or the rollup of an address: run
  [`analytics.backfill_rollup_change`](#reprocessing-after-a-rollup-change).

The sensor compares `transaction.inserted_at` and `updated_at` with
`hourly_metrics.updated_at`. Both are written by `now()` of the database, so
the indexer and Dagster must use the same database time zone (UTC).

## Checks

Asset checks (`src/analytics/defs/checks.py`) find metrics that are wrong
although every run succeeded. They are not partitioned: each one reads only
the recent periods, so its cost does not grow with the history, and an old
known mismatch does not keep it failing.

| Check | Runs | Fails when |
| --- | --- | --- |
| `hourly_metrics:matches_source_tables` | hourly at :20 | The transactions, blocks or blobs of a global hourly row differ from the `transaction` and `blobs_on_transactions` tables. It compares the 48 hours before the 3 hours that the catch-up schedule re-aggregates. |
| `hourly_metrics:data_is_fresh` | every 10 minutes (:07, :17, ...) | The newest aggregated block is older than `DAGSTER_METRICS_MAX_LAG_MINUTES` (default 60). The description tells whether the indexer has newer transactions (the pipeline is behind) or not (the indexer has stopped, or the chain has had no blob transaction). |
| `hourly_metrics:dimensions_add_up` | hourly at :20 | For one of the last 48 hours (the in-progress hour included), the category rows do not add up to the global row, or the rollup rows do not add up to the `rollup` category row. |
| `daily_metrics:address_activity_is_consistent` | hourly at :20 | For one of the last 14 closed days of the global row: the active addresses are not between the larger role and the sum of the roles, a new value is more than its active value, or a total is not the total of the day before plus the new value. The days without address activity are not compared. |
| `daily_metrics:sums_match_hourly_metrics`, `weekly_metrics:sums_match_daily_metrics`, `monthly_metrics:sums_match_daily_metrics`, `yearly_metrics:sums_match_monthly_metrics` | hourly at :20 | A row of a closed period is not the sum of the rows it is aggregated from, or a row is missing or extra. It compares the last closed periods: 14 days, 8 weeks, 6 months or 2 years. A period is closed 1 hour after its end. |

`data_is_fresh` has the `ERROR` severity, the others `WARN`. The checks
compare only the columns with an exact type (INTEGER, BIGINT and DECIMAL), not
the ETH prices and the USD fees (DOUBLE PRECISION). The time windows are
passed to the database as UTC times without a time zone and as dates, so the
results do not depend on the time zone of the database session.

On a chain where an hour without blob transactions is normal (testnets,
Gnosis), `data_is_fresh` fails in these hours. Set
`DAGSTER_METRICS_MAX_LAG_MINUTES` higher on these deployments.

The periods before the windows are not checked again. To check an older
range, for example after you restore a backup, backfill it: the backfill
rewrites the rollups from the levels they come from.

How to fix a failure:

- `matches_source_tables`: backfill `hourly_metrics` and the levels downstream
  of it for the hours in the `first_mismatches` metadata. Usually, data was
  indexed or reorged after the catch-up schedule re-aggregated these hours.
- `sums_match_*`: materialize the partitions in the `first_mismatches`
  metadata again. Usually, the cascade did not run after an upstream update.
- `dimensions_add_up`: a run writes all the rows of an hour in one statement,
  so a failure means a bug in the hourly SQL. Fix it, then backfill.
- `address_activity_is_consistent`: materialize the days in the
  `first_mismatches` metadata again. If a day before them has no address
  activity, backfill `daily_metrics` from that day. A total that does not
  follow the day before it usually comes from a re-run of an older day.

The checks run from their own automation condition (a cron tick), through the
`default_automation_condition_sensor`. The jobs of the schedules
(`hourly_metrics_job` and the rollup levels) leave the checks out, and the
cascade does not run them, so the live runs do not get slower. A backfill (also
the one that `analytics.backfill_rollup_change` launches) or a **Materialize**
from the UI runs the checks of the selected assets with each run: the Dagster
backfill API has no option to leave them out. As the checks read only the
recent periods, this adds little time to each run. Their results during a backfill can fail
while the levels are rewritten one after the other; `metrics_check_alert`
does not report these failures until the backfill ends.

## Alerts

- `metrics_run_failure_alert`: any failed run.
- `backfill_failure_alert`: a backfill that ends failed (`FAILED` or
  `COMPLETED_FAILED`). A backfill that fails cancels its queued runs, so no
  run alert fires for it.
- `hourly_metrics_staleness_alert`: `hourly_metrics` not updated for 30
  minutes; alerts once when it goes stale and once when it recovers.
- `metrics_late_data_sensor`: hours re-aggregated because of
  [late data](#late-data); alerts once for each new range.
- `metrics_check_alert`: a [check](#checks) fails; alerts once when it fails
  and once when it passes again. While a backfill is in progress, it does not
  report the new failures of the checks other than `data_is_fresh`, because a
  backfill rewrites the levels one after the other. It reports them after the
  backfill if they still fail.
- `run_queue_backlog_alert`: a run that keeps the metrics current (a live or
  catch-up schedule run, a Declarative Automation run, or a manual run) has
  waited in the queue for more than 20 minutes; alerts once when that starts
  and once when the queue moves again. The alert names the backfills that hold
  the queue: a backfill can take every run and pool slot a metrics table has
  (see [Concurrency](#concurrency)), and the live runs of that table then wait
  until it ends. The runs of a backfill waiting for each other don't count.

`metrics_run_failure_alert`, `backfill_failure_alert` and
`run_queue_backlog_alert` are enabled by default.
`hourly_metrics_staleness_alert`, `metrics_check_alert` and
`metrics_late_data_sensor` are stopped by default, the same as the live
schedules: enable them after you enable the schedules and the initial backfill
completes. For
`hourly_metrics_staleness_alert`, only updates of the current or the previous
hour partition count, so a backfill does not hide a stopped live schedule. The
sensors always log the alert, and post it to every destination that is
configured on the code location (`dagster-blobscan`) container:

- **Slack** (or any service that accepts a Slack-compatible `{"text": ...}`
  payload): set `DAGSTER_ALERT_WEBHOOK_URL`.
- **[ntfy](https://docs.ntfy.sh/)**: set `NTFY_URL` (the server, for example
  `https://ntfy.example.com`) and `NTFY_TOKEN` (an access token with write
  access to the topic). `NTFY_TOPIC` defaults to `blobscan-dagster` and
  `NTFY_TITLE` to `Dagster`; set the title to tell environments apart. The
  emoji code at the start of the alert sets the ntfy tag and priority:
  `:rotating_light:` (failed run or backfill) is high (4), `:warning:` is
  default (3), and `:white_check_mark:` and `:arrows_counterclockwise:` are
  low (2). Set `DAGSTER_UI_URL` (the webserver's address, for example
  `http://localhost:3003`) and tapping the notification opens what the alert
  is about: the failed run, the failed backfill, the asset's checks, or
  `hourly_metrics`.

The destinations are independent: if one fails, the alert is still sent to the
other, and the error is logged.

## Concurrency

`dagster.yaml` allows at most 5 concurrent runs, and at most 2 runs per
backfill (`applyLimitPerUniqueValue` on `dagster/backfill`), so live refreshes
keep running during a backfill. The limit is per backfill because Declarative
Automation launches its runs as backfills too, each with its own id: with one
limit for all backfills, its runs waited behind a long backfill.

The runs that keep the metrics current (the live and catch-up schedules,
`all_time_metrics_schedule`, Declarative Automation through
`default_automation_condition_sensor`, and `metrics_late_data_sensor`) carry
`dagster/priority: 10` (`LIVE_RUN_TAGS` in `jobs.py`). The run queue starts
higher priorities first, and their steps get a freed pool slot first, so they
don't wait for a backfill that queued its runs earlier. A backfill can still
hold slots of a table, so keep each pool's limit above the per-backfill limit
(2): a backfill then always leaves a free slot for the live runs.

Each metrics asset has its own concurrency pool (`metrics/<table>`). Set each
pool's limit to 3. Runs of one table write different partitions, so they don't
collide, and in parallel they finish sooner (two `hourly_metrics` weeks took
~90s each in parallel, against 113-162s one at a time). A limit of 1 or 2 is not
enough: a backfill can take every slot of a table, and the live runs of that
table wait for its runs to finish.

```bash
for t in hourly daily weekly monthly yearly all_time \
  address_hourly address_daily address_weekly address_monthly address_yearly \
  address_all_time; do
  dagster instance concurrency set "metrics/${t}_metrics" 3
done
```

Limits can also be set from the Dagster UI (Deployment > Concurrency). Do not
use `concurrency.pools.default_limit` in `dagster.yaml`: with Postgres storage,
initializing a pool whose row already exists fails with
`InFailedSqlTransaction`. Pools without a limit are unlimited.
