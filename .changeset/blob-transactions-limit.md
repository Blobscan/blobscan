---
"@blobscan/api": minor
---

**Breaking:** limited the transactions that `GET /blobs/{id}` (`blob.getByBlobId`) returns. Before, a blob in 38,624 transactions made a 54 MB response.

The route returns only the transactions in canonical blocks (before, it also returned those in reorged blocks), at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and adds `transactionCount` with the number of its transactions in canonical blocks. The transactions are in the order of `getTransactionsByBlobId`: newest first, then by transaction index and by blob index, from high to low.
