---
"@blobscan/dagster": minor
---

Added the address activity metrics to the network metrics. Each network level reads the address metrics of the same level, and `hourly_metrics_job` runs `address_hourly_metrics` before `hourly_metrics`. The values of `total_unique_senders` and `total_unique_receivers` change. After the deploy, backfill the address metrics, then all the `daily_metrics` partitions, the `hourly_metrics` partitions of the last 30 days, and `all_time_metrics`.
