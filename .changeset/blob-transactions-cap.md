---
"@blobscan/api": minor
"@blobscan/rest-api-server": minor
"@blobscan/web": minor
"@blobscan/docs": patch
"@blobscan/db": minor
---

Bounded the transactions returned for a blob (a blob in 38,624 transactions made a 54 MB response) and moved the cursor-paginated routes to `/v2`.

- Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
- Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob without its transactions and without their count, so the cost of the response does not depend on the number of transactions.
- Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): the positions of a blob in transactions, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). Each row has the position (`txHash`, `index`, `txIndex` and the block fields) and does not repeat the blob. With `expand=transaction`, `transaction` has the same format as the items of `GET /v2/transactions`. With `expand=block`, `block` has the block. With `count=true`, `totalTransactions` has the number of transactions in canonical blocks.
- **Breaking:** `GET /blobs/{id}` (`blob.getByBlobId`) returns only the transactions in canonical blocks (before, it also returned those in reorged blocks), at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and adds `transactionCount` with the number of its transactions in canonical blocks. The transactions are in the order of `getTransactionsByBlobId`: newest first, then by transaction index and by blob index, from high to low.
- Fixed `GET /blobs/{id}` with `expand=transaction,block`: the block values replaced the transaction values with the same names (for example `blobGasUsed`). The block is now in `block`.
- `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format, and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.
- The ETH/USD prices of a blob's transactions are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.
- The blob page gets the blob from `getByBlobIdV2` and lists its transactions from `getTransactionsByBlobId`, 100 at a time. It gets the total from a separate `count=true` request with `ps=1`.
- Added the index `blobs_on_transactions_blob_order_idx` on `(blob_hash, block_timestamp, tx_index, index, tx_hash)` and removed `blobs_on_transactions_blob_hash_idx`. Both migrations use `CONCURRENTLY`, so they do not lock the table for writes.
- Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.
