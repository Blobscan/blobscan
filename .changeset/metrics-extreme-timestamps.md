---
"@blobscan/db": minor
"@blobscan/dagster": minor
"@blobscan/api": minor
---

Added the time of each maximum and minimum value to the metrics tables: `max_blob_gas_price_at`, `min_blob_gas_price_at`, `max_eth_price_at` and `min_eth_price_at`. A blob gas price gets the timestamp of its block, and an ETH price gets the timestamp of its price row. When many rows have the same value, the time is the earliest one. The Dagster aggregation fills these columns at each level, and `stats.getOverall` and `stats.getTimeseries` return them. The columns stay `NULL` for the old rows until you backfill `hourly_metrics` in Dagster.
