---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
---

Added `totalChainBlocks` to the metrics tables. It is the number of blocks of the period, with or without blobs. A missed slot is not counted. `totalBlocks` counts only the blocks with blob transactions, thus use `totalChainBlocks` to get a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. `GET /stats/timeseries` and `GET /stats/overall` return it.

It is a global-only metric, the same as `totalBlobGasLimit`, and it is `null` in the same periods.

The in-progress hour now has blob space values. An hour without its end boundary counts its blocks up to its last block with blobs. Before, `totalBlobGasLimit`, `totalBlobGasTarget` and the blob space utilization of that hour were `null`. When the end boundary comes, Dagster aggregates the hour again with all its blocks.

Older rows have a `null` `totalChainBlocks`: backfill all the `hourly_metrics` partitions in Dagster to fill them.
