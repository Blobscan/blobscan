---
"@blobscan/db": patch
---

`backfill:transactions` skips the transactions of reorged blocks, which have no receipt: before, each run reported them as failed and ended with an error. It also reads the transactions in block order, with the block number index, instead of in the random order of their hashes
