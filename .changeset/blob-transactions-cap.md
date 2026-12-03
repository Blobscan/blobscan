---
"@blobscan/api": minor
"@blobscan/rest-api-server": minor
"@blobscan/web": minor
"@blobscan/docs": patch
"@blobscan/db": patch
---

Bounded the transactions returned for a blob (a blob in 38,624 transactions made a 54 MB response) and moved the cursor-paginated routes to `/v2`.

- Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
- Added `GET /v2/blobs/{id}` (`blob.getSummaryByBlobId`): the blob with `transactionCount` (its transactions in canonical blocks) and no transaction list.
- Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): the transactions of a blob with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The rows do not repeat the blob.
- **Breaking:** `GET /blobs/{id}` (`blob.getByBlobId`) returns only the transactions in canonical blocks (before, it also returned those in reorged blocks), at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and adds `transactionCount` with the number of its transactions in canonical blocks. The transactions are in the order of `getTransactionsByBlobId`: newest first, then by transaction index and by blob index, from high to low.
- `blob.getAdjacentBlob` returns the blob in the `getSummaryByBlobId` format, and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.
- The ETH/USD prices of a blob's transactions are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.
- The blob page gets the blob from `getSummaryByBlobId` and lists its transactions from `getTransactionsByBlobId`, 100 at a time, with the total.
- Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.
