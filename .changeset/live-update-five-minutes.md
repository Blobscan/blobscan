---
"@blobscan/dagster": patch
---

Changed the interval of the live metrics updates from 10 minutes to 5 minutes. `live_hourly_schedule` now runs every 5 minutes, and `all_time_metrics_schedule` runs every 5 minutes at :03, :08, and so on
