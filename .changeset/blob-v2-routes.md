---
"@blobscan/api": minor
"@blobscan/rest-api-server": minor
"@blobscan/docs": patch
---

Moved the cursor-paginated routes to `/v2` and added routes that return the transactions of a blob page by page.

- Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
- Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob and the first page of its positions in transactions (`transactions` and `pagination`). It takes `ps` (default 50), `sort`, `type` and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
- Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): each page of the positions of a blob, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The `nextCursor` of `GET /v2/blobs/{id}` continues here, and the rows do not repeat the blob. With `count=true`, `totalTransactions` has the total. Only this route counts, because the total depends on the list parameters and is not a field of the blob.
- The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
- `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format (with the first page for the given `expand` and `ps`), and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.
