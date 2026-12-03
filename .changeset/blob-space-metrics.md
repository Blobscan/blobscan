---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
"@blobscan/web": minor
---

Added the blob space utilization and the blob usage size distribution metrics.

- `totalBlobGasLimit` and `totalBlobGasTarget` are global-only metrics. Each one is the blob gas limit (or target) of each slot of the period, added together. Dagster calculates them from the blob schedule of the chain (`CHAIN_ID`). They are NULL for a chain that Dagster does not know.
- `blobSpaceUtilization` and `blobSpaceTargetUtilization` are the blob gas used divided by the limit and by the target.
- `totalBlobsUsage0To25`, `totalBlobsUsage25To50`, `totalBlobsUsage50To75` and `totalBlobsUsage75To100` are the number of blobs whose usage size is in each range of the blob size. They are available for each category and rollup.

The stats page shows a Blob Space Utilization chart, a Blob Usage Size Distribution chart, and two new cards. Each chart has a full-view page: `/stat/blob-space-utilization` and `/stat/blob-usage-size-distribution`.

After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill.
