---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
"@blobscan/web": minor
---

Added the blob space utilization and the blob usage size distribution metrics.

- `totalBlobGasLimit` and `totalBlobGasTarget` are global-only metrics. Each one is the blob gas limit (or target) of each block of the period, with or without blobs, added together. Dagster calculates them from the forks of the chain (`CHAIN_ID`) and the block time boundaries. They are NULL for a chain that Dagster does not know, and for an hour without its block time boundaries.
- `blobSpaceUtilization` and `blobSpaceTargetUtilization` are the blob gas used divided by the limit and by the target.
- `totalBlobsUsage0To25`, `totalBlobsUsage25To50`, `totalBlobsUsage50To75` and `totalBlobsUsage75To100` are the number of blobs whose usage size is in each range of the blob size. They are available for each category and rollup. A period has these values only when all its hours with blobs have them. Thus the four values always add up to `totalBlobs`.
- Added the `block_time_boundary` table and the `PUT /indexer/block-time-boundaries` endpoint. The indexer sends the last block before each full UTC hour and before each fork activation time. After a reorg, the indexer sends the boundaries again, and the new rows replace the old ones.

The stats page shows a Blob Space Utilization chart, a Blob Usage Size Distribution chart, and two new cards. Each chart has a full-view page: `/stat/blob-space-utilization` and `/stat/blob-usage-size-distribution`. The utilization chart shows the blob gas target as a line. On its full-view page, a vertical line marks each fork activation of the network.

After the deploy, the indexer must send the block time boundaries, also for the past hours and fork activation times. Then run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill. Until the backfill of the last 48 hours is complete, the dimension check fails for these hours, because their old rows have no range counts.
