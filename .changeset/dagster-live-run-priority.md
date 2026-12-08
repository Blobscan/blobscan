---
"@blobscan/dagster": minor
---

The runs that keep the metrics current (live and catch-up schedules, `all_time_metrics_schedule`, Declarative Automation and late-data runs) now carry `dagster/priority: 10`, so they start before backfill runs and get freed pool slots first. The backfill run limit in `dagster.yaml` now applies per backfill (2 runs each), so Declarative Automation runs, which Dagster launches as backfills, no longer wait behind a long backfill.
