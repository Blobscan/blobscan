---
"@blobscan/dagster": minor
---

Added the address activity metrics to the network metrics. Each network level reads the address metrics of the same level, and `hourly_metrics_job` runs `address_hourly_metrics` before `hourly_metrics`. The values of `total_unique_senders` and `total_unique_receivers` change. The address metrics have the new `received_first_non_self_block_timestamp`. After the deploy, backfill the address metrics and `address_all_time_metrics`, then all the `daily_metrics` partitions, the `hourly_metrics` partitions of the last 30 days, and `all_time_metrics`.
