---
"@blobscan/api": minor
---

Added the `granularity` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). Each time frame allows the same granularities as `/stats/timeseries` without `categories` and `rollups`. Without the parameter, the periods are hours for `1d` and `7d`, and days for the other time frames, as before.
