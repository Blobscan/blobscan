---
"@blobscan/api": minor
"@blobscan/web": minor
---

Added the 6M (`180d`) time frame to the time frame selector of the chart pages and of the address analytics. It allows the `day` and `week` granularities. The `180d` time frame of `/stats/timeseries` does not allow `granularity=month` now.

The chart pages of the stats (`/stat/...`) now show the last year (`365d`) by default and not all the time.

The stats page has a new Blob Usage section. It contains the blob size metrics and charts, which were in the Blobs section.
