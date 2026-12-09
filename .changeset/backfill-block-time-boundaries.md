---
"@blobscan/db": minor
---

Add `backfill:block-time-boundaries`, a command that creates the block time boundaries of the hours that were indexed before the indexer sent them. The blob space metrics of those hours stay `NULL` without them. It finds the last block before each full hour and each fork activation time with a few requests to an execution node, and does not change the boundaries that are already stored
