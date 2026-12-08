---
"@blobscan/api": minor
---

Added the address activity metrics to `GET /stats/timeseries` and `GET /stats/overall`: the active, new, churned and total senders, receivers and addresses, and the active rollups. Added `GET /stats/address-activity`, which gives the unique active addresses, the new addresses and the mean active days of a time frame. The values of `totalUniqueSenders` and `totalUniqueReceivers` change: they are now the new senders and the new receivers of the canonical transactions, a self-sender is not a receiver, and the category and rollup series have no receivers.
