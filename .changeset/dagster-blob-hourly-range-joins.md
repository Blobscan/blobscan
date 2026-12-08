---
"@blobscan/dagster": patch
---

`hourly_metrics` aggregates the blobs much faster. The blob query now reads the transactions and the blobs of the window with range scans and hash joins, and not with one lookup by hash for each blob row. On staging, one week went from 85 seconds to 5.6 seconds, and a different week went from 203 seconds to 9.9 seconds. The rows were the same. A backfill that aggregates all the hours again is now many times faster.
