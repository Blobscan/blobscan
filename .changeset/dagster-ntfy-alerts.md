---
"@blobscan/dagster": minor
---

Added ntfy as an alert destination. When `NTFY_URL` and `NTFY_TOKEN` are set, the Dagster alerts are also published to the `NTFY_TOPIC` topic (default `blobscan-dagster`), with a priority and an emoji tag taken from the alert. `DAGSTER_ALERT_WEBHOOK_URL` keeps working, and a failure of one destination doesn't stop the other. With `DAGSTER_UI_URL`, tapping a notification opens the failed run, backfill or asset in the Dagster UI.
