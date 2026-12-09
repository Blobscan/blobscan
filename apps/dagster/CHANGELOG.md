# @blobscan/dagster

## 0.12.1

### Patch Changes

- [#1233](https://github.com/Blobscan/blobscan/pull/1233) [`35f6ae4`](https://github.com/Blobscan/blobscan/commit/35f6ae4132ba9f18c8a4105d151324edefba8efc) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the interval of the live metrics updates from 10 minutes to 5 minutes. `live_hourly_schedule` now runs every 5 minutes, and `all_time_metrics_schedule` runs every 5 minutes at :03, :08, and so on

## 0.12.0

### Minor Changes

- [#1202](https://github.com/Blobscan/blobscan/pull/1202) [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the execution fees to the address metrics tables: `sent_total_execution_base_fee`, `sent_total_priority_fee` and their USD columns, and the same columns with the `received_` prefix. A row has NULL in these columns when one or more of its transactions have no execution fee data. After the migration, backfill the address metrics partitions in Dagster to fill the old rows.

## 0.11.2

### Patch Changes

- [#1216](https://github.com/Blobscan/blobscan/pull/1216) [`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add Chiado, Gnosis's testnet (chain id 10200), with Gnosis's blob parameters. `NETWORK_NAME=chiado` was accepted by the environment validation, but the chain was not defined, so the API and the web app could not start with it. The web app links Chiado's Blockscout and beacon explorers

## 0.11.1

### Patch Changes

- [#1213](https://github.com/Blobscan/blobscan/pull/1213) [`6e4f17c`](https://github.com/Blobscan/blobscan/commit/6e4f17cf830499745ab0cd66601240131418f17a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Gnosis uses its own blob parameters: a 1 gwei minimum blob base fee, an update fraction of 1,112,826, and 1 target and 2 max blobs per block. Gnosis blob gas prices were computed with Ethereum mainnet's (1 wei minimum, 3 and 6 blobs, later 6 and 9), so blob fees were understated, and the blob space metrics used the wrong target and limit. Chains can now override the blob parameters of a fork. Gnosis blocks indexed before this release keep their stored blob gas price until it is recomputed

## 0.11.0

### Minor Changes

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the blob space utilization and blob usage range metrics. Dagster counts the blocks of each hour from the block time boundaries. After the deploy, run a backfill of the `hourly_metrics` partitions.

- [#1199](https://github.com/Blobscan/blobscan/pull/1199) [`c49d1fa`](https://github.com/Blobscan/blobscan/commit/c49d1fa86cee54804e10fbe87ae222b922a7a475) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - The runs that keep the metrics current (live and catch-up schedules, `all_time_metrics_schedule`, Declarative Automation and late-data runs) now carry `dagster/priority: 10`, so they start before backfill runs and get freed pool slots first. The backfill run limit in `dagster.yaml` now applies per backfill (2 runs each), so Declarative Automation runs, which Dagster launches as backfills, no longer wait behind a long backfill.

- [#1187](https://github.com/Blobscan/blobscan/pull/1187) [`6d60c3f`](https://github.com/Blobscan/blobscan/commit/6d60c3f3f57060538ebe84abdf1406023c2407e1) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added ntfy as an alert destination. When `NTFY_URL` and `NTFY_TOKEN` are set, the Dagster alerts are also published to the `NTFY_TOPIC` topic (default `blobscan-dagster`), with a priority and an emoji tag taken from the alert. `DAGSTER_ALERT_WEBHOOK_URL` keeps working, and a failure of one destination doesn't stop the other. With `DAGSTER_UI_URL`, tapping a notification opens the failed run, backfill or asset in the Dagster UI.

- [#1198](https://github.com/Blobscan/blobscan/pull/1198) [`5e3debf`](https://github.com/Blobscan/blobscan/commit/5e3debf230c8dbd14ca2333b6b1c039366637973) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added the `run_queue_backlog_alert` sensor: it alerts when runs that keep the metrics current (schedule, automation or manual runs) wait more than 20 minutes in the queue, usually behind a backfill that holds every slot, and names that backfill. It alerts again when the queue moves.

- [#1181](https://github.com/Blobscan/blobscan/pull/1181) [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the execution fees of blob transactions to the metrics tables: `totalExecutionBaseFee`, `totalPriorityFee`, `totalExecutionBaseFeeUsd`, and `totalPriorityFeeUsd`. `GET /stats/timeseries` and `GET /stats/overall` return them.

  The execution fees of a metrics row are `null` when one or more of its transactions have no execution fee data (gas used, effective gas price, or base fee per gas of the block). The rollups and the all-time row follow the same rule. Before you use these metrics, run the transaction backfill (`pnpm --filter @blobscan/db backfill:transactions`), and then backfill all the `hourly_metrics` partitions in Dagster.

- [#1182](https://github.com/Blobscan/blobscan/pull/1182) [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the time of each maximum and minimum value to the metrics tables: `max_blob_gas_price_at`, `min_blob_gas_price_at`, `max_eth_price_at` and `min_eth_price_at`. A blob gas price gets the timestamp of its block, and an ETH price gets the timestamp of its price row. When many rows have the same value, the time is the earliest one. The Dagster aggregation fills these columns at each level, and `stats.getOverall` and `stats.getTimeseries` return them. The columns stay `NULL` for the old rows until you backfill `hourly_metrics` in Dagster.

- [#1185](https://github.com/Blobscan/blobscan/pull/1185) [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `totalChainBlocks` to the metrics and the stats endpoints: the number of blocks of the period, with or without blobs. Use it as the divisor of a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. The in-progress hour now has blob space values. Backfill all the `hourly_metrics` partitions to fill the older rows.

- [#1197](https://github.com/Blobscan/blobscan/pull/1197) [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the address activity metrics to the network metrics. Each network level reads the address metrics of the same level, and `hourly_metrics_job` runs `address_hourly_metrics` before `hourly_metrics`. The values of `total_unique_senders` and `total_unique_receivers` change. The address metrics have the new `received_first_non_self_block_timestamp`. After the deploy, backfill the address metrics and `address_all_time_metrics`, then all the `daily_metrics` partitions, the `hourly_metrics` partitions of the last 30 days, and `all_time_metrics`.

### Patch Changes

- [#1201](https://github.com/Blobscan/blobscan/pull/1201) [`b34c0f2`](https://github.com/Blobscan/blobscan/commit/b34c0f2ed87a57a474669349afdb4e608b39557e) Thanks [@PJColombo](https://github.com/PJColombo)! - `hourly_metrics` aggregates the blobs much faster. The blob query now reads the transactions and the blobs of the window with range scans and hash joins, and not with one lookup by hash for each blob row. On staging, one week went from 85 seconds to 5.6 seconds, and a different week went from 203 seconds to 9.9 seconds. The rows were the same. A backfill that aggregates all the hours again is now many times faster.

- [#1200](https://github.com/Blobscan/blobscan/pull/1200) [`425e785`](https://github.com/Blobscan/blobscan/commit/425e785f35ee62afffd704acab356d999804df56) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - The operations guide now recommends a concurrency pool limit of 3 per metrics table instead of 1. It has to be above the per-backfill run limit (2), or a backfill can take every slot of a table and the live runs wait for it.

## 0.10.1

### Patch Changes

- [#1118](https://github.com/Blobscan/blobscan/pull/1118) [`a17f6e5`](https://github.com/Blobscan/blobscan/commit/a17f6e525f5d51bbed11b22b31fb549434afcca0) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Run `metrics_late_data_sensor` every hour instead of every 5 minutes. Late data is rare, and each evaluation scans the last 30 days, so an hourly check is enough.

## 0.10.0

### Minor Changes

- [#1116](https://github.com/Blobscan/blobscan/pull/1116) [`83cc60f`](https://github.com/Blobscan/blobscan/commit/83cc60f251eb0ff3f87568f63ecc25ee710d0a33) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add `metrics_late_data_sensor`, which re-aggregates the hours of `hourly_metrics` that the indexer changed after they were aggregated, for example after an outage of the indexer. It looks at the last 30 days, waits until the indexer has not written to an hour for 15 minutes, starts one run per range of changed hours (at most one week each), and alerts once per range. The rollup levels follow through their automation conditions. The sensor is stopped by default. Its runs are retried twice. When a reorg makes a block canonical again, the indexer API bumps the `updated_at` of the block's transactions, so the sensor sees the change.

## 0.9.0

### Minor Changes

- [#1114](https://github.com/Blobscan/blobscan/pull/1114) [`b7c66e4`](https://github.com/Blobscan/blobscan/commit/b7c66e4170021e7efe85a70f8ec10f3deade5a29) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add asset checks to the network metrics. They compare the hourly counts with the source tables, each rollup level with the level it is aggregated from, and the category and rollup rows of each hour with their totals, over the recent periods only (the last 48 hours, or the last closed days, weeks, months and years). A freshness check fails when the newest aggregated block is older than `DAGSTER_METRICS_MAX_LAG_MINUTES` (default 60). The checks run from a cron automation condition, and the scheduled jobs no longer run checks with their assets. A new `metrics_check_alert` sensor (stopped by default) alerts once when a check fails and once when it passes again, and waits for running backfills to end before it reports consistency failures.

### Patch Changes

- [#1111](https://github.com/Blobscan/blobscan/pull/1111) [`c485f72`](https://github.com/Blobscan/blobscan/commit/c485f72810d915f54c35577aa8a6a3c0ad69339e) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated Dagster to 1.13.29 to match the Helm chart.

## 0.8.0

### Minor Changes

- [#1083](https://github.com/Blobscan/blobscan/pull/1083) [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the metrics of each address. New tables keep the hourly (last 30 days), daily, weekly, monthly, yearly and all-time values of each address as sender and as receiver. New Dagster assets fill them, and a daily schedule deletes the hourly rows older than 30 days. As for the network metrics, the weekly and monthly values come from the daily rows, the yearly values come from the monthly rows, and the all-time values come from the closed years, months and days.

## 0.7.0

### Minor Changes

- [#1088](https://github.com/Blobscan/blobscan/pull/1088) [`4596075`](https://github.com/Blobscan/blobscan/commit/4596075d1486ba0bedda6821440c24fb6f03e21e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added a command that launches the metrics backfill after a rollup change

## 0.6.0

### Minor Changes

- [#1074](https://github.com/Blobscan/blobscan/pull/1074) [`a943787`](https://github.com/Blobscan/blobscan/commit/a943787137d3eb62dc0ab248eb024e9f667be59b) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the block range to the hourly, daily, weekly, monthly, yearly and all-time metrics tables: `first_block_number`, `last_block_number`, `first_slot`, `last_slot`, `first_epoch`, `last_epoch`, `first_block_timestamp` and `last_block_timestamp`. Dagster sets them each time it aggregates a period.

  Each row gets the range of its own transactions. As a result, a category or a rollup row can have a smaller range than the global row. The epoch comes from the block, and it is NULL when the block has no epoch.

  The existing rows have NULL values until Dagster aggregates their periods again.

## 0.5.0

### Minor Changes

- [#1053](https://github.com/Blobscan/blobscan/pull/1053) [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `updated_at` column to the hourly, daily, weekly, monthly and yearly metrics tables. Dagster sets it each time it aggregates a period. The timeseries stats endpoint gives `currentPeriod.updatedAt`, the time of the last update of the current period. The series do not include it as a metric.

  The chart tooltip of the current period shows a red pulse and "Live" next to the date, and the time of the last update below it (for example, "Updated 5 minutes ago"). The metrics docs describe the current period.

  The existing rows get the time of the migration as their update time.

### Patch Changes

- [#1055](https://github.com/Blobscan/blobscan/pull/1055) [`fab34cb`](https://github.com/Blobscan/blobscan/commit/fab34cb54ba58a24cf8f51e1bb5c7b0f6a592103) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix HIGH/CRITICAL vulnerabilities reported by Trivy.

  - Dagster: upgrade the locked `certifi`, `cryptography`, `filelock`, `fsspec`, `mako`, `oauthlib`, `pyasn1` and `urllib3`
  - Raise the `follow-redirects` override to 1.16.2

## 0.4.0

### Minor Changes

- [#1050](https://github.com/Blobscan/blobscan/pull/1050) [`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxBlobGasPrice` and `minBlobGasPrice` metrics. Dagster calculates them from the blob gas price of the blocks in each period, and the stats endpoints return them in the global dimension. The Avg. Blob Gas Price chart is now the Blob Gas Price chart: it shows the maximum, the average and the minimum, with a band between the maximum and the minimum. Its full-view page moves from `/stat/avg-blob-gas-price` to `/stat/blob-gas-price`, and the old URL redirects to the new one.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill.

- [#1048](https://github.com/Blobscan/blobscan/pull/1048) [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxEthPrice`, `minEthPrice` and `avgEthPrice` metrics. Dagster calculates them from the ETH/USD prices for each period, and the stats endpoints return them in the global dimension. The stats page shows them in a new ETH Price chart.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill. Do the same after you load ETH prices that are more than 3 hours old (for example, after an ETH price syncer outage): the hourly catch-up schedule only calculates the last 3 hours again.

- [#1049](https://github.com/Blobscan/blobscan/pull/1049) [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the USD fee metrics `totalBlobBaseFeeUsd`, `totalBlobAsCalldataFeeUsd` and `totalBlobMaxFeeUsd` to the metrics tables and to the stats endpoints. Also add `totalUsdPricedTransactions`, the count of the transactions that have a USD fee. Dagster converts the fee of each transaction at the ETH/USD price of the minute of its block, as the API does for a transaction, and then adds the results. A transaction with no price for its minute is not included, and a metric is `null` when no transaction in its group has a price.

  The calldata fee metrics (`totalBlobAsCalldataFee`, `avgBlobAsCalldataFee` and `totalBlobAsCalldataFeeUsd`) now use the gas price of the transaction, not the blob gas price, as the API does for a transaction. The old values are too low.

  The stats page shows the Total Blob Fees and Total Tx Fees Saved cards in USD. The Total Blob Base Fees and Avg. Blob Base Fee charts start in USD, and each chart has a toggle next to its Full View link that switches it to ETH. Their detail pages have the same toggle, and the URL keeps the unit (`?unit=usd`). The USD average is the total USD fee divided by `totalUsdPricedTransactions`, so a transaction with no price does not make the average too low. Formatted ETH amounts now show the unit as "Ether", not "ether".

  The new columns are empty after the migration. The price syncer must write one price each minute (`ETH_PRICE_SYNCER_CRON_PATTERN="* * * * *"`). Backfill `eth_usd_price` back to Dencun first, and then backfill the metrics partitions.

## 0.3.0

### Minor Changes

- [#1033](https://github.com/Blobscan/blobscan/pull/1033) [`d3b4a09`](https://github.com/Blobscan/blobscan/commit/d3b4a0936cc14d896bf8b50d4c567603c85e43ac) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the current period to the time series charts. `stats.getTimeseries` (`GET /stats/timeseries`) has a new optional `includeCurrentPeriod` input. When it is `true`, the response includes the current day, which is not complete, and gives its timestamp in `data.currentPeriod`. A line chart shows the current day as a dotted segment with a hollow point. A bar chart shows it as a dashed, lighter bar. The charts refresh it every 5 minutes. Dagster now updates the current daily, weekly, monthly and yearly metrics after each hourly update. A new schedule, which is running by default, updates `all_time_metrics` every 10 minutes

## 0.2.2

### Patch Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

## 0.2.1

### Patch Changes

- [`00825bc`](https://github.com/Blobscan/blobscan/commit/00825bcfa42547194293452603d1864080a076d7) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Remove `concurrency.pools.default_limit` from the Dagster instance config: with Postgres storage it fails with `InFailedSqlTransaction` when a pool row already exists. Pool limits are now set explicitly

- [#1017](https://github.com/Blobscan/blobscan/pull/1017) [`332f0b9`](https://github.com/Blobscan/blobscan/commit/332f0b9edd8d4195223e24317101b01d479b7f85) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Made the metrics `avg_*` columns Postgres stored generated columns (total / count of the same row) and removed the average calculations from the Dagster aggregation SQL

## 0.2.0

### Minor Changes

- [#1022](https://github.com/Blobscan/blobscan/pull/1022) [`3d43190`](https://github.com/Blobscan/blobscan/commit/3d431905cba50d5ce598cdd0efafacef5e0d8f74) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added a `backfill_failure_alert` sensor that reports backfills ending FAILED or COMPLETED_FAILED to DAGSTER_ALERT_WEBHOOK_URL

### Patch Changes

- [#1019](https://github.com/Blobscan/blobscan/pull/1019) [`9514f99`](https://github.com/Blobscan/blobscan/commit/9514f995dcd428945f4da50a9e34f3c66ab8e85e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Upgrade Dagster to 1.13.26 to fix a Postgres connection leak that exhausted the database's connections during backfills, and move the run concurrency limits under `concurrency.runs` so the instance config loads

## 0.1.0

### Minor Changes

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added run failure and hourly_metrics staleness alerts (optional Slack-compatible webhook), a daily_metrics asset check comparing against legacy daily_stats, per-table run concurrency limits, and a shared Postgres engine per resource

### Patch Changes

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Documented the initial metrics backfill and reprocessing after SQL changes

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replace metrics rows within the partition window on re-aggregation so reorged or removed groups no longer leave stale rows, and re-aggregate the last 3 hours in the hourly catch-up schedule

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replaced live metrics sensors with schedules that derive partition keys from the partition definitions, unblocked all-time metrics from missing upstream partitions, forwarded DATABASE_URL/CHAIN_ID and the Docker network to run containers, validated CHAIN_ID, and stopped the integration setup from creating migrations

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Computed all-time averages from totals, bucketed hourly blob metrics by `blobs_on_transactions.block_timestamp`, returned `NULL` instead of `0` for empty hourly averages, ran metrics writes through a single `PostgresResource.transaction()` helper, validated the aggregate SQL template and bumped Postgres to 17 in local compose and CI

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed dagster lint, type-check and test failures in CI

- [#969](https://github.com/Blobscan/blobscan/pull/969) [`e9f545d`](https://github.com/Blobscan/blobscan/commit/e9f545d73158b44b638dd8a56451ca84a17964fb) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Aligned weekly sensor and weekly partition start date to Monday-based weeks, and fixed stale Prisma schema paths in integration test setup
