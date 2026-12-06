---
title: API
nextjs:
  metadata:
    title: API
    description: Blobscan API
---

Blobscan provides `api.blobscan.com`, a REST API that you can use to retrieve blobs, blocks and transactions metrics and use them in your own dashboards.

This API provides also some endpoints that are used internally by the [Indexer](indexer). For security, these endpoints
are protected with a shared secret that is used for digitally signing JSON Web Tokens (JWT).
This is what the `SECRET_KEY` environment variable is for.

{% callout title="Swagger UI" %}
[Explore the API documentation.](https://api.blobscan.com/)
{% /callout %}

## Pagination

The `/blocks`, `/transactions`, and `/blobs` endpoints keep page-number pagination. Use `p` for the page number (default 1) and `ps` for the page size (default 50). Their request parameters and response fields are unchanged.

## Cursor pagination (v2)

The `/v2/blocks`, `/v2/transactions`, `/v2/blobs`, and `/v2/blobs/{id}/transactions` endpoints use cursor pagination. To get the first page, omit `cursor`:

```http
GET /v2/transactions?ps=50
```

The response includes the resource list and a `pagination` object:

```json
{
  "transactions": [],
  "pagination": {
    "nextCursor": null,
    "previousCursor": null
  }
}
```

A cursor is a string that the client can use to request another page. Pass that string unchanged as the `cursor` parameter to get that page. Both directions use the same parameter. A `null` cursor means that no page exists in that direction. To return to the first page, omit `cursor` again.

Keep the resource, filters, and sort order the same when you use a cursor. If you change them, start with the first page. The server checks the cursor structure and position values. It does not check whether the query settings have changed. The cursor format is internal to the server; clients must not decode or construct tokens.

The `ps` parameter sets the page size. Its default is 50. It must be an integer from 1 to 100. The v2 routes do not accept `p`; requests that include it return an error. Use the existing unversioned routes if your client needs page-number pagination.

Total counts are optional. Use `count=true` to include the resource total. Pagination does not require a total count.

Each request uses the current database state. A cursor records a position, so it can still work if the record at that position was removed. Results can change after a chain reorganization. Pagination does not preserve a fixed snapshot between requests.

The server infers the opposite page from the cursor direction instead of querying for it. A request with a next cursor returns a previous cursor; a request with a previous cursor returns a next cursor. If matching records change, that inferred page can be empty. Empty pages return an inclusive recovery cursor in the opposite direction. Clients can also omit the cursor to restart from the first page.

## v2 endpoints (beta)

The `/v2` endpoints are grouped under the **beta** tag in the Swagger UI. They can still change in incompatible ways.

## Blobs and their transactions

A blob is normally in one transaction, but the same blob can be posted again: some blobs are in tens of thousands of transactions.

- `GET /v2/blobs/{id}` returns the blob (by versioned hash or KZG commitment) and the first page of its positions in transactions, newest first: `transactions` and `pagination`. It accepts `ps` (default 50), `sort`, `type` (`canonical` by default, or `reorged`) and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
- `GET /v2/blobs/{id}/transactions` returns each page of the positions, with the same parameters, `cursor` and `count`. Send it the `pagination.nextCursor` of `GET /v2/blobs/{id}` to get the second page. Its rows do not repeat the blob. With `count=true`, `totalTransactions` has the number of positions of the blob. If `nextCursor` of `GET /v2/blobs/{id}` is `null`, the first page has all of them.
- The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
- `GET /blobs/{id}` returns only the transactions in canonical blocks, at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and `transactionCount`, the number of its transactions in canonical blocks. Use `GET /v2/blobs/{id}/transactions` for the others, and `type=reorged` for the transactions in reorged blocks.
