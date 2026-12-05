---
"@blobscan/db": minor
---

Added the index `blobs_on_transactions_blob_order_idx` on `(blob_hash, block_timestamp, tx_index, index, tx_hash)` for the pages of the transactions of a blob, and removed `blobs_on_transactions_blob_hash_idx`. Both migrations use `CONCURRENTLY`, so they do not lock the table for writes.
