---
"@blobscan/api": minor
"@blobscan/web": patch
---

Added the `includeCurrentPeriod` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). By default, the timeseries now stops at the last closed period, the same as `/stats/timeseries`. To get the current period, set `includeCurrentPeriod=true`.
