---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
---

Added `totalChainBlocks` to the metrics tables. It is the number of blocks of the period, with or without blobs. A missed slot is not counted. `totalBlocks` counts only the blocks with blob transactions, thus use `totalChainBlocks` to get a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. `GET /stats/timeseries` and `GET /stats/overall` return it.

It is a global-only metric, the same as `totalBlobGasLimit`. In an hour, it is `null` when `totalBlobGasLimit` is `null`. A day, week, month, year or the all-time row is `null` when one of its hours has a `totalBlobGasLimit` but no `totalChainBlocks`. Thus `totalBlobGasLimit / totalChainBlocks` is always correct when it is not `null`.

The in-progress hour now has blob space values. An hour without its end boundary counts its blocks up to its last block with blobs. Before, `totalBlobGasLimit`, `totalBlobGasTarget` and the blob space utilization of that hour were `null`. When the end boundary comes, Dagster aggregates the hour again with all its blocks. Until then, the values of the hour are partial.

Older rows have a `null` `totalChainBlocks`: backfill all the `hourly_metrics` partitions in Dagster to fill them.
