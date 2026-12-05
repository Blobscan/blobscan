---
"@blobscan/api": patch
---

Fixed `GET /blobs/{id}` with `expand=transaction,block`: the block values replaced the transaction values with the same names (for example `blobGasUsed`). The block is now in `block`.
