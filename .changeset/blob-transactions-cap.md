---
"@blobscan/api": minor
"@blobscan/rest-api-server": minor
"@blobscan/web": minor
"@blobscan/docs": patch
"@blobscan/db": minor
---

Bounded the transactions returned for a blob (a blob in 38,624 transactions made a 54 MB response) and moved the cursor-paginated routes to `/v2`.

- Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
- Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob and the first page of its positions in transactions (`transactions` and `pagination`). It takes `ps` (default 50), `sort`, `type` and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
- Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): each page of the positions of a blob, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The `nextCursor` of `GET /v2/blobs/{id}` continues here, and the rows do not repeat the blob. With `count=true`, `totalTransactions` has the total. Only this route counts, because the total depends on the list parameters and is not a field of the blob.
- The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
- **Breaking:** `GET /blobs/{id}` (`blob.getByBlobId`) returns only the transactions in canonical blocks (before, it also returned those in reorged blocks), at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and adds `transactionCount` with the number of its transactions in canonical blocks. The transactions are in the order of `getTransactionsByBlobId`: newest first, then by transaction index and by blob index, from high to low.
- Fixed `GET /blobs/{id}` with `expand=transaction,block`: the block values replaced the transaction values with the same names (for example `blobGasUsed`). The block is now in `block`.
- `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format (with the first page for the given `expand` and `ps`), and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.
- The ETH/USD prices of a blob's transactions are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.
- The blob page gets the blob and its first 10 transactions from `getByBlobIdV2`. A blob in more than one transaction shows its transactions in a table, in a card under the details (rollup icon, transaction hash, block, age and position), with 10 rows in each page. The card has the cursor pagination of the other tables in its header, and gets the other pages from `getTransactionsByBlobId`. The page is in the URL (`cursor`, `page` and `ps`), as in the other tables, so that a link can open it. The details show the newest transaction of the blob (block, transaction, timestamp, category and position), also when the blob is in more than one transaction. Only a blob with more than one page sends a separate `count=true` request for the total.
- Added the index `blobs_on_transactions_blob_order_idx` on `(blob_hash, block_timestamp, tx_index, index, tx_hash)` and removed `blobs_on_transactions_blob_hash_idx`. Both migrations use `CONCURRENTLY`, so they do not lock the table for writes.
- Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.
