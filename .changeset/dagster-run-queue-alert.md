---
"@blobscan/dagster": minor
---

Added the `run_queue_backlog_alert` sensor: it alerts when runs that keep the metrics current (schedule, automation or manual runs) wait more than 20 minutes in the queue, usually behind a backfill that holds every slot, and names that backfill. It alerts again when the queue moves.
