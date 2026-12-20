---
"@blobscan/dagster": minor
---

Remove the legacy Discord/Slack alert webhook. Dagster alerts are now sent only to ntfy when `NTFY_URL` and `NTFY_TOKEN` are configured; `DAGSTER_ALERT_WEBHOOK_URL` is ignored.
