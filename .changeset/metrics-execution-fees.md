---
"@blobscan/api": minor
"@blobscan/dagster": minor
"@blobscan/db": minor
---

Added the execution fees of blob transactions to the metrics tables: `totalExecutionBaseFee`, `totalPriorityFee`, `totalExecutionBaseFeeUsd`, and `totalPriorityFeeUsd`. `GET /stats/timeseries` and `GET /stats/overall` return them.

The execution fees of a metrics row are `null` when one or more of its transactions have no execution fee data (gas used, effective gas price, or base fee per gas of the block). The rollups and the all-time row follow the same rule. Before you use these metrics, run the transaction backfill (`pnpm --filter @blobscan/db backfill:transactions`), and then backfill all the `hourly_metrics` partitions in Dagster.
