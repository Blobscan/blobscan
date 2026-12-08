---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
---

Added `totalChainBlocks` to the metrics and the stats endpoints: the number of blocks of the period, with or without blobs. Use it as the divisor of a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. The in-progress hour now has blob space values. Backfill all the `hourly_metrics` partitions to fill the older rows.
