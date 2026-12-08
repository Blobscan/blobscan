---
"@blobscan/dagster": patch
---

The operations guide now recommends a concurrency pool limit of 3 per metrics table instead of 1. It has to be above the per-backfill run limit (2), or a backfill can take every slot of a table and the live runs wait for it.
