---
"@blobscan/dagster": minor
---

Added the blob space utilization and blob usage range metrics. Dagster counts the blocks of each hour from the block time boundaries. After the deploy, run a backfill of the `hourly_metrics` partitions.
