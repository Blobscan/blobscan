---
"@blobscan/api": minor
---

Added `minActiveDays` and `maxActiveDays` to each role of `GET /stats/address-activity`: the lowest and the highest number of active days of one address in the time frame. The values are null for the `All` time frame.
