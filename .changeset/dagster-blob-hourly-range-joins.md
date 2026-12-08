---
"@blobscan/dagster": patch
---

`hourly_metrics` aggregates the blobs much faster. The blob query now reads the transactions and the blobs of the window with range scans and hash joins, and not with one lookup by hash for each blob row. On staging, a week went from 85 to 203 seconds to 2 to 10 seconds, with the same rows. A backfill that aggregates all the hours again is now many times faster.
