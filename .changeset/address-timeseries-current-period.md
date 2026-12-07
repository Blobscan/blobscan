---
"@blobscan/api": minor
"@blobscan/web": patch
---

Added the `includeCurrentPeriod` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). By default, the timeseries now stops at the last closed period, the same as `/stats/timeseries`. To get the current period, set `includeCurrentPeriod=true`. The response then gives the current period in `currentPeriod`, the same as `/stats/timeseries`.

Breaking: before this change, the address timeseries always included the current period. API clients that need the current period must now send `includeCurrentPeriod=true`.
