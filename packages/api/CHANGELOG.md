# @blobscan/api

## 0.50.0

### Minor Changes

- [#1235](https://github.com/Blobscan/blobscan/pull/1235) [`3eb55b0`](https://github.com/Blobscan/blobscan/commit/3eb55b03970283281f4adf287cf1e9cd6c405ed9) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `granularity` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). Each time frame allows the same granularities as `/stats/timeseries` without `categories` and `rollups`. Without the parameter, the periods are hours for `1d` and `7d`, and days for the other time frames, as before.

## 0.49.0

### Minor Changes

- [#1205](https://github.com/Blobscan/blobscan/pull/1205) [`d7a12bf`](https://github.com/Blobscan/blobscan/commit/d7a12bf184e3c7428a54183e247a707f6b415dde) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `minActiveDays` and `maxActiveDays` to each role of `GET /stats/address-activity`: the lowest and the highest number of active days of one address in the time frame. The values are null for the `All` time frame.

- [#1202](https://github.com/Blobscan/blobscan/pull/1202) [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the rankings endpoint (`/rankings/{entity}`). It returns the rollups or the sender addresses in the order of a metric (blobs, blob transactions, total fee or blob usage size), for a rolling window of 24 hours, 7 days or 30 days. The `category` parameter gives only the sender addresses with a rollup label or only the ones with no rollup label. Each row has its rank, its rank in the previous window, its share of the network total, and the values of the metric through the window.

- [#1221](https://github.com/Blobscan/blobscan/pull/1221) [`35b145e`](https://github.com/Blobscan/blobscan/commit/35b145ed8e6e5dce9ea52f23f84f3ec00bd4ccfa) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the 6M (`180d`) time frame to the time frame selector of the chart pages and of the address analytics. It allows the `day` and `week` granularities. The `180d` time frame of `/stats/timeseries` does not allow `granularity=month` now.

### Patch Changes

- Updated dependencies [[`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de)]:
  - @blobscan/db@0.39.0
  - @blobscan/blob-storage-manager@0.15.9

## 0.48.4

### Patch Changes

- Updated dependencies [[`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2)]:
  - @blobscan/chains@0.7.0

## 0.48.3

### Patch Changes

- Updated dependencies [[`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86)]:
  - @blobscan/db@0.38.0
  - @blobscan/env@0.7.0
  - @blobscan/blob-storage-manager@0.15.8

## 0.48.2

### Patch Changes

- [`2b56da7`](https://github.com/Blobscan/blobscan/commit/2b56da749593432a3f50b3459ed4f1c20e0eb337) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - `GET /blobs/{id}` counts the transactions of a blob as all its rows minus the rows in forked blocks, without joining each row's block. For a blob in hundreds of thousands of transactions the count takes seconds instead of most of a minute

## 0.48.1

### Patch Changes

- [`e3392d6`](https://github.com/Blobscan/blobscan/commit/e3392d657a645bcd52e7bcc01a2599106fe215d7) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - `GET /blobs/{id}` counts the transactions of the blob with a separate query filtered by its hash. The relation count it used before grouped the whole `blobs_on_transactions` table and took minutes on mainnet

## 0.48.0

### Minor Changes

- [#1193](https://github.com/Blobscan/blobscan/pull/1193) [`adfdabe`](https://github.com/Blobscan/blobscan/commit/adfdabeb87f0169aade0991332614cca172027e5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `includeCurrentPeriod` parameter to the address timeseries endpoint (`/addresses/{address}/stats/timeseries`). By default, the timeseries now stops at the last closed period, the same as `/stats/timeseries`. To get the current period, set `includeCurrentPeriod=true`. The response then gives the current period in `currentPeriod`, the same as `/stats/timeseries`.

  Breaking: before this change, the address timeseries always included the current period. API clients that need the current period must now send `includeCurrentPeriod=true`.

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `PUT /indexer/block-time-boundaries` endpoint, and the new blob space metrics in the stats endpoints. The indexer must send the past block time boundaries after the deploy.

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - **Breaking:** limited the transactions that `GET /blobs/{id}` (`blob.getByBlobId`) returns. Before, a blob in 38,624 transactions made a 54 MB response.

  The route returns only the transactions in canonical blocks (before, it also returned those in reorged blocks), at most `transactionsLimit` of them (default 100, maximum 1000), newest first, and adds `transactionCount` with the number of its transactions in canonical blocks. The transactions are in the order of `getTransactionsByBlobId`: newest first, then by transaction index and by blob index, from high to low.

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Moved the cursor-paginated routes to `/v2` and added routes that return the transactions of a blob page by page.

  - Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
  - Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob and the first page of its positions in transactions (`transactions` and `pagination`). It takes `ps` (default 50), `sort`, `type` and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
  - Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): each page of the positions of a blob, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The `nextCursor` of `GET /v2/blobs/{id}` continues here, and the rows do not repeat the blob. With `count=true`, `totalTransactions` has the total. Only this route counts, because the total depends on the list parameters and is not a field of the blob.
  - The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
  - `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format (with the first page for the given `expand` and `ps`), and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.

- [#1181](https://github.com/Blobscan/blobscan/pull/1181) [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the execution fees of blob transactions to the metrics tables: `totalExecutionBaseFee`, `totalPriorityFee`, `totalExecutionBaseFeeUsd`, and `totalPriorityFeeUsd`. `GET /stats/timeseries` and `GET /stats/overall` return them.

  The execution fees of a metrics row are `null` when one or more of its transactions have no execution fee data (gas used, effective gas price, or base fee per gas of the block). The rollups and the all-time row follow the same rule. Before you use these metrics, run the transaction backfill (`pnpm --filter @blobscan/db backfill:transactions`), and then backfill all the `hourly_metrics` partitions in Dagster.

- [#1182](https://github.com/Blobscan/blobscan/pull/1182) [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the time of each maximum and minimum value to the metrics tables: `max_blob_gas_price_at`, `min_blob_gas_price_at`, `max_eth_price_at` and `min_eth_price_at`. A blob gas price gets the timestamp of its block, and an ETH price gets the timestamp of its price row. When many rows have the same value, the time is the earliest one. The Dagster aggregation fills these columns at each level, and `stats.getOverall` and `stats.getTimeseries` return them. The columns stay `NULL` for the old rows until you backfill `hourly_metrics` in Dagster.

- [#1185](https://github.com/Blobscan/blobscan/pull/1185) [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `totalChainBlocks` to the metrics and the stats endpoints: the number of blocks of the period, with or without blobs. Use it as the divisor of a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. The in-progress hour now has blob space values. Backfill all the `hourly_metrics` partitions to fill the older rows.

- [#1197](https://github.com/Blobscan/blobscan/pull/1197) [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the address activity metrics to `GET /stats/timeseries` and `GET /stats/overall`: the active, new, churned and total senders, receivers and addresses, and the active rollups. Added `GET /stats/address-activity`, which gives the unique active addresses, the new addresses and the mean active days of a time frame. The values of `totalUniqueSenders` and `totalUniqueReceivers` change: they are now the new senders and the new receivers of the canonical transactions, a self-sender is not a receiver, and the category and rollup series have no receivers.

### Patch Changes

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed the ETH/USD prices of the transactions of a blob. The prices are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.

  Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed `GET /blobs/{id}` with `expand=transaction,block`: the block values replaced the transaction values with the same names (for example `blobGasUsed`). The block is now in `block`.
- Updated dependencies [[`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6), [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f), [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839), [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782)]:
  - @blobscan/db@0.37.0
  - @blobscan/blob-storage-manager@0.15.7

## 0.47.0

### Minor Changes

- [#1143](https://github.com/Blobscan/blobscan/pull/1143) [`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added receipt-based transaction fees, execution status, raw input, and an RPC backfill command. Added fee breakdowns, historical USD values, block fee totals, and value-shaped loading skeletons. Updated indexer documentation.

### Patch Changes

- Updated dependencies [[`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc)]:
  - @blobscan/db@0.36.0
  - @blobscan/blob-storage-manager@0.15.6

## 0.46.2

### Patch Changes

- [#1154](https://github.com/Blobscan/blobscan/pull/1154) [`ab63265`](https://github.com/Blobscan/blobscan/commit/ab6326513ce3c066e8dc81be111753181ffb8579) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed search errors for numbers above the database integer limit. These searches now return no results.

- [#1120](https://github.com/Blobscan/blobscan/pull/1120) [`d0d6d60`](https://github.com/Blobscan/blobscan/commit/d0d6d60ebe29184046b9f4827c9a7e21165df567) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the extra page-existence query from cursor pagination for blobs, blocks, and transactions. Inferred the opposite page from the cursor direction and kept empty-page recovery cursors, so navigation requires one page lookup instead of two.
- Updated dependencies [[`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f)]:
  - @blobscan/rollups@0.11.0
  - @blobscan/db@0.35.1

## 0.46.1

### Patch Changes

- [#1116](https://github.com/Blobscan/blobscan/pull/1116) [`83cc60f`](https://github.com/Blobscan/blobscan/commit/83cc60f251eb0ff3f87568f63ecc25ee710d0a33) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add `metrics_late_data_sensor`, which re-aggregates the hours of `hourly_metrics` that the indexer changed after they were aggregated, for example after an outage of the indexer. It looks at the last 30 days, waits until the indexer has not written to an hour for 15 minutes, starts one run per range of changed hours (at most one week each), and alerts once per range. The rollup levels follow through their automation conditions. The sensor is stopped by default. Its runs are retried twice. When a reorg makes a block canonical again, the indexer API bumps the `updated_at` of the block's transactions, so the sensor sees the change.

## 0.46.0

### Minor Changes

- [#1105](https://github.com/Blobscan/blobscan/pull/1105) [`89b569a`](https://github.com/Blobscan/blobscan/commit/89b569a1fc6e5831e8b085f90be7d77e8ff7c658) Thanks [@PJColombo](https://github.com/PJColombo)! - Added cursor pagination at `/v1/blocks`, `/v1/blobs`, and `/v1/transactions`. Kept the existing unversioned list routes and tRPC `getAll` procedures compatible. Updated the web lists, including address page transactions, to use the new `getAllByCursor` procedures. Added First, Previous, and Next controls with cursor state in the URL, current and total page numbers, and item count badges that stay visible during page navigation. Replaced counts in parentheses with the shared count badge in detail page headings, search result headings, and Starknet table headings. Reduced count badge sizes relative to their headers and matched the loading skeleton to each badge size. Restricted web page sizes to 10, 25, 50, and 100, with 50 as the default for invalid route values.

  The new v1 routes use the returned `pagination.nextCursor` or `pagination.previousCursor` token through `cursor`. Their page size must be an integer from 1 to 100. The existing routes still accept `p` and keep their previous page-size rules.

  Reject numeric cursor positions above the database integer limit with a client error.

## 0.45.0

### Minor Changes

- [#1083](https://github.com/Blobscan/blobscan/pull/1083) [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `address` router with `getOverall` and `getTimeseries`, which return the metrics of an address as sender and as receiver. `getOverall` also returns the category of the address, its longest streak and its longest gap, and `getTimeseries` returns the self-sends and their blobs. Add an `address` filter to `tx.getAll` that returns the transactions where the address is the sender or the receiver.

### Patch Changes

- Updated dependencies [[`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1)]:
  - @blobscan/db@0.35.0
  - @blobscan/blob-storage-manager@0.15.5
  - @blobscan/rollups@0.10.2

## 0.44.0

### Minor Changes

- [#1082](https://github.com/Blobscan/blobscan/pull/1082) [`a790102`](https://github.com/Blobscan/blobscan/commit/a790102c5e861dca9a574196655ffcc7be89d5ee) Thanks [@PJColombo](https://github.com/PJColombo)! - Added previous/next navigation to the blob details page. The arrows move to the adjacent blob in the same transaction. After the last blob of a transaction, the next arrow moves to the first blob of the next transaction of the same sender. Before the first blob, the previous arrow moves to the last blob of the previous transaction of the sender.

  The new `blob.getAdjacentBlob` procedure returns the previous or the next blob of a blob position, in the format of `blob.getByBlobId`. The page sends it only when the user clicks an arrow, and puts the blob in the cache of the next page.

- [#1081](https://github.com/Blobscan/blobscan/pull/1081) [`c4ca720`](https://github.com/Blobscan/blobscan/commit/c4ca720b071c2d1b398e5e87ef02a920d1c4158f) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the slow sender transaction navigation queries that filled the database connection pool. One SQL query now gets the previous and next transactions of the sender with the `(from_id, block_timestamp, index)` index. The transaction page starts this request at the same time as the transaction request.

  **Breaking change:** The `tx.getAdjacentsByAddress` procedure has the new name `tx.getSenderAdjacentsByHash`. Its input is now only the transaction `hash`, not `senderAddress`, `blockTimestamp` and `txIndex`. For an unknown hash, it now throws a `NOT_FOUND` error.

- [#1092](https://github.com/Blobscan/blobscan/pull/1092) [`f885151`](https://github.com/Blobscan/blobscan/commit/f885151f21aa1c0ae12b67bb518e1b6f70d8f55c) Thanks [@PJColombo](https://github.com/PJColombo)! - The transaction page now requests the previous or next transaction of the sender only when the user clicks an arrow. The new `tx.getSenderAdjacentTx` procedure returns the full adjacent transaction in the format of `tx.getByHash`, so a click sends only one request. When the sender has no transaction in that direction, the page stays on the same transaction and disables the arrow. If the request fails, the page shows a message next to the arrows.

  **Breaking change:** The `tx.getSenderAdjacentsByHash` procedure has the new name `tx.getSenderAdjacentTx`. Its input is now the transaction `hash`, a `direction` (`"prev"` or `"next"`) and the `expand` of `tx.getByHash`. It returns the adjacent transaction in the format of `tx.getByHash`, or `null` when there is no transaction in that direction. It does not return `{ prevTxHash, nextTxHash }`.

## 0.43.1

### Patch Changes

- [#1077](https://github.com/Blobscan/blobscan/pull/1077) [`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the search and the address filters, which did not find addresses with upper-case letters (for example, checksummed addresses). The API now changes addresses to lower case before it reads the database.

- [#1070](https://github.com/Blobscan/blobscan/pull/1070) [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de) Thanks [@PJColombo](https://github.com/PJColombo)! - Exported the zod model schemas and `transactionAllComputedFieldsSchema` from the `@blobscan/db` index. Changed the imports from `@blobscan/db/prisma/zod`, `@blobscan/db/prisma/extensions` and `@blobscan/rollups/src/RollupRegistry` to the package indexes.
- Updated dependencies [[`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13), [`4c6d710`](https://github.com/Blobscan/blobscan/commit/4c6d7107e62a738467af716c342d1d0e1300291a), [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de), [`a943787`](https://github.com/Blobscan/blobscan/commit/a943787137d3eb62dc0ab248eb024e9f667be59b), [`b791ab2`](https://github.com/Blobscan/blobscan/commit/b791ab2d07cec44602d50407756e41bd9fa3af65)]:
  - @blobscan/db@0.34.0
  - @blobscan/chains@0.6.0
  - @blobscan/rollups@0.10.0
  - @blobscan/blob-storage-manager@0.15.4

## 0.43.0

### Minor Changes

- [#1066](https://github.com/Blobscan/blobscan/pull/1066) [`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0) Thanks [@PJColombo](https://github.com/PJColombo)! - Add a granularity selector to the chart pages: hourly, daily, weekly, monthly and yearly. It is in the filter bar, next to the time frame selector, and it shows only the granularities that the time frame allows. When the new time frame does not allow the selected granularity, the chart uses the default granularity of the time frame.

  The timeseries stats endpoint has a new `granularity` parameter. It also reads the monthly and yearly metrics tables. A granularity that the time frame does not allow gives a `BAD_REQUEST` error. Without the parameter, the endpoint uses the default granularity (in bold).

  | Time frame      | Global                     | With `categories` or `rollups` |
  | --------------- | -------------------------- | ------------------------------ |
  | `1d`            | **hour**                   | **hour**                       |
  | `7d`            | **hour**, day              | hour, **day**                  |
  | `15d`           | hour, **day**              | **day**                        |
  | `30d`           | hour, **day**, week        | **day**, week                  |
  | `90d`           | **day**, week              | day, **week**                  |
  | `180d`          | **day**, week, month       | day, **week**, month           |
  | `365d`          | **day**, week, month       | **week**, month                |
  | `All` (default) | day, **week**, month, year | **week**, month, year          |

  This changes the default periods of three time frames. With `categories` or `rollups`, `7d` now gives daily periods, and `90d` gives weekly periods. Stacked bars with one segment for each rollup are easier to read with fewer periods. Without `categories` and `rollups`, `All` now gives weekly periods, because its number of daily periods increases each day.

  `@blobscan/zod` now exports the time frame and granularity schemas and their types: `timeFrameSchema`, `TimeFrame`, `metricsGranularitySchema` and `MetricsGranularity`. `@blobscan/api` and `@blobscan/web` import them from there. `@blobscan/api` no longer exports the `TimeFrame` type.

### Patch Changes

- Updated dependencies [[`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0)]:
  - @blobscan/zod@0.2.0
  - @blobscan/blob-storage-manager@0.15.3
  - @blobscan/db@0.33.1
  - @blobscan/env@0.6.1
  - @blobscan/logger@0.1.6
  - @blobscan/open-telemetry@0.0.12

## 0.42.0

### Minor Changes

- [#1062](https://github.com/Blobscan/blobscan/pull/1062) [`e94615f`](https://github.com/Blobscan/blobscan/commit/e94615f794baeea4c6a8bcc4bc62f533d7272764) Thanks [@PJColombo](https://github.com/PJColombo)! - Add a time frame selector to the chart pages: 24H, 7D, 1M, 3M, 1Y and All. It is in the filter bar, and the pages with only global values now show the filter bar too. The chart dates show in UTC, because the periods start at UTC boundaries.

  The timeseries stats endpoint reads the hourly, daily or weekly metrics table for the time frame. The response gives the length of the periods in `granularity`. It does not sample the daily metrics any more. A sampled timeseries showed only one day out of every 3, 4 or 7 days.

  | Time frame                      | Global | With `categories` or `rollups` |
  | ------------------------------- | ------ | ------------------------------ |
  | `1d`, `7d`                      | hour   | hour                           |
  | `15d`, `30d`, `90d`             | day    | day                            |
  | `180d`, `365d`, `All` (default) | day    | week                           |

  This changes the periods of the existing time frames: `1d` and `7d` now give hourly periods, and `180d`, `365d` and `All` give weekly periods when the request has `categories` or `rollups`.

  A gap in a series now keeps a `null` value for a metric that the series does not have (for example, a global-only metric in a rollup series). Before, the gap got a zero, and the response failed the output validation.

- [#1053](https://github.com/Blobscan/blobscan/pull/1053) [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `updated_at` column to the hourly, daily, weekly, monthly and yearly metrics tables. Dagster sets it each time it aggregates a period. The timeseries stats endpoint gives `currentPeriod.updatedAt`, the time of the last update of the current period. The series do not include it as a metric.

  The chart tooltip of the current period shows a red pulse and "Live" next to the date, and the time of the last update below it (for example, "Updated 5 minutes ago"). The metrics docs describe the current period.

  The existing rows get the time of the migration as their update time.

### Patch Changes

- Updated dependencies [[`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f)]:
  - @blobscan/db@0.33.0
  - @blobscan/blob-storage-manager@0.15.2
  - @blobscan/rollups@0.9.2

## 0.41.0

### Minor Changes

- [#1050](https://github.com/Blobscan/blobscan/pull/1050) [`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxBlobGasPrice` and `minBlobGasPrice` metrics. Dagster calculates them from the blob gas price of the blocks in each period, and the stats endpoints return them in the global dimension. The Avg. Blob Gas Price chart is now the Blob Gas Price chart: it shows the maximum, the average and the minimum, with a band between the maximum and the minimum. Its full-view page moves from `/stat/avg-blob-gas-price` to `/stat/blob-gas-price`, and the old URL redirects to the new one.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill.

- [#1048](https://github.com/Blobscan/blobscan/pull/1048) [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxEthPrice`, `minEthPrice` and `avgEthPrice` metrics. Dagster calculates them from the ETH/USD prices for each period, and the stats endpoints return them in the global dimension. The stats page shows them in a new ETH Price chart.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill. Do the same after you load ETH prices that are more than 3 hours old (for example, after an ETH price syncer outage): the hourly catch-up schedule only calculates the last 3 hours again.

- [#1049](https://github.com/Blobscan/blobscan/pull/1049) [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the USD fee metrics `totalBlobBaseFeeUsd`, `totalBlobAsCalldataFeeUsd` and `totalBlobMaxFeeUsd` to the metrics tables and to the stats endpoints. Also add `totalUsdPricedTransactions`, the count of the transactions that have a USD fee. Dagster converts the fee of each transaction at the ETH/USD price of the minute of its block, as the API does for a transaction, and then adds the results. A transaction with no price for its minute is not included, and a metric is `null` when no transaction in its group has a price.

  The calldata fee metrics (`totalBlobAsCalldataFee`, `avgBlobAsCalldataFee` and `totalBlobAsCalldataFeeUsd`) now use the gas price of the transaction, not the blob gas price, as the API does for a transaction. The old values are too low.

  The stats page shows the Total Blob Fees and Total Tx Fees Saved cards in USD. The Total Blob Base Fees and Avg. Blob Base Fee charts start in USD, and each chart has a toggle next to its Full View link that switches it to ETH. Their detail pages have the same toggle, and the URL keeps the unit (`?unit=usd`). The USD average is the total USD fee divided by `totalUsdPricedTransactions`, so a transaction with no price does not make the average too low. Formatted ETH amounts now show the unit as "Ether", not "ether".

  The new columns are empty after the migration. The price syncer must write one price each minute (`ETH_PRICE_SYNCER_CRON_PATTERN="* * * * *"`). Backfill `eth_usd_price` back to Dencun first, and then backfill the metrics partitions.

### Patch Changes

- Updated dependencies [[`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120), [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e), [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78)]:
  - @blobscan/db@0.32.0
  - @blobscan/blob-storage-manager@0.15.1
  - @blobscan/rollups@0.9.1

## 0.40.0

### Minor Changes

- [#1033](https://github.com/Blobscan/blobscan/pull/1033) [`d3b4a09`](https://github.com/Blobscan/blobscan/commit/d3b4a0936cc14d896bf8b50d4c567603c85e43ac) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the current period to the time series charts. `stats.getTimeseries` (`GET /stats/timeseries`) has a new optional `includeCurrentPeriod` input. When it is `true`, the response includes the current day, which is not complete, and gives its timestamp in `data.currentPeriod`. A line chart shows the current day as a dotted segment with a hollow point. A bar chart shows it as a dashed, lighter bar. The charts refresh it every 5 minutes. Dagster now updates the current daily, weekly, monthly and yearly metrics after each hourly update. A new schedule, which is running by default, updates `all_time_metrics` every 10 minutes

- [#1035](https://github.com/Blobscan/blobscan/pull/1035) [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Migrated the API to tRPC 11 and replaced `trpc-openapi` with `trpc-to-openapi`. Updated the web client to tRPC 11 and React Query 5, removed the temporary `trpc-openapi` patch, and aligned binary/seed data with the TypeScript 5.9 buffer types.

- [#1037](https://github.com/Blobscan/blobscan/pull/1037) [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376) Thanks [@PJColombo](https://github.com/PJColombo)! - Remove the Swarm stamp job.

  - `SwarmStorage` reads the batch ID from `SWARM_BATCH_ID`. It does not read it from the database.
  - `SWARM_BATCH_ID` is required when `SWARM_STORAGE_ENABLED=true`.
  - Remove the `SWARM_STAMP_CRON_PATTERN` env variable.
  - Remove the `blobStoragesState.getState` procedure and the Swarm fields from the app state.
  - Remove the Swarm blob data expiry indicator from the web app.

- [#1043](https://github.com/Blobscan/blobscan/pull/1043) [`18fcbaa`](https://github.com/Blobscan/blobscan/commit/18fcbaa15f134143cb39cefa102a96b12d188795) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add `/healthz` and `/readyz` endpoints for liveness and readiness probes. Readiness checks Postgres and Redis and returns `503` when either dependency is unavailable.

  `/healthcheck` keeps working but is deprecated: use `/healthz` for liveness checks that must not depend on Postgres or Redis, and `/readyz` when a check should include both dependencies.

### Patch Changes

- [#1035](https://github.com/Blobscan/blobscan/pull/1035) [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Resolve the remaining dependency advisories.

  - Upgrade Next.js, Zod, ECharts, Turborepo, T3 env, Prisma, and Prisma instrumentation
  - Align Prisma Client and `@prisma/instrumentation` on 6.19.3
  - Move Prisma CLI configuration to `prisma.config.ts` so Prisma 6 resolves the existing migrations directory
  - Override Prisma's `deepmerge-ts` dependency with the fixed `8.0.2` release
  - Handle Prisma 6 `Uint8Array` byte fields
  - Replace the unmaintained `zod-prisma` generator with `zod-prisma-types` for native Zod 4 support and update API imports to the generated `*Schema` names
  - Migrate chart typings, env defaults, and generated error snapshots
  - Add regression coverage for env validation in Vitest/CI runs

- Updated dependencies [[`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376), [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a)]:
  - @blobscan/blob-storage-manager@0.15.0
  - @blobscan/db@0.31.1
  - @blobscan/env@0.6.0
  - @blobscan/open-telemetry@0.0.11
  - @blobscan/zod@0.1.1

## 0.39.0

### Minor Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

### Patch Changes

- Updated dependencies [[`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415)]:
  - @blobscan/db@0.31.0
  - @blobscan/env@0.5.0
  - @blobscan/blob-propagator@0.11.0
  - @blobscan/blob-storage-manager@0.14.0
  - @blobscan/rollups@0.9.0

## 0.38.0

### Patch Changes

- [#1025](https://github.com/Blobscan/blobscan/pull/1025) [`d5db628`](https://github.com/Blobscan/blobscan/commit/d5db6280a013b4c6b12b7db5f743215487fcadba) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed re-indexing a blob overwriting its KZG proof with the point at infinity. Since Fulu, beacon nodes return that value in place of the proof of a blob they rebuilt from PeerDAS data; the upsert now keeps the stored proof when the incoming one is that placeholder.

- Updated dependencies [[`501fc9b`](https://github.com/Blobscan/blobscan/commit/501fc9b820a3390d086cbbfea272faeae007c1e5), [`d5db628`](https://github.com/Blobscan/blobscan/commit/d5db6280a013b4c6b12b7db5f743215487fcadba), [`332f0b9`](https://github.com/Blobscan/blobscan/commit/332f0b9edd8d4195223e24317101b01d479b7f85)]:
  - @blobscan/db@0.30.0
  - @blobscan/blob-propagator@0.10.0
  - @blobscan/blob-storage-manager@0.13.0
  - @blobscan/rollups@0.8.0

## 0.37.1

### Patch Changes

- [#1002](https://github.com/Blobscan/blobscan/pull/1002) [`b954d1e`](https://github.com/Blobscan/blobscan/commit/b954d1ec7f899da8b09f53959c38e7f170e58b10) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed slow GET /blocks queries when filtering by slot range by ordering on `slot` instead of `number` (~9.5s → ~5ms). Fixed a REST API crash from the Matomo middleware calling the non-existent `logger.warning()`.

- Updated dependencies [[`68d6570`](https://github.com/Blobscan/blobscan/commit/68d6570999479564e9a8acded06b431812eb1ae3), [`f9accce`](https://github.com/Blobscan/blobscan/commit/f9acccec34b8c34e2cea93989f626eab96b0ca1a)]:
  - @blobscan/db@0.29.1

## 0.37.0

### Minor Changes

- [#998](https://github.com/Blobscan/blobscan/pull/998) [`74b33ba`](https://github.com/Blobscan/blobscan/commit/74b33ba464a10b31127a1f395ff67ee585e2e70a) Thanks [@PJColombo](https://github.com/PJColombo)! - Implement `IpfsStorage.storeBlob` via the blobscan-ipld push endpoint

  `IpfsStorage` can now write blobs (previously read-only): `_storeBlob`
  POSTs the blob plus its beacon/execution context to the blobscan-ipld
  service's `POST /blob` endpoint and persists the returned `data_cid` as the
  reference. To carry the extra fields the endpoint requires (commitment,
  tx hash, blob index, slot, epoch, block number, block hash), a new
  optional `BlobContext` is threaded through `BlobStorage.storeBlob`,
  `BlobStorageManager`, the propagator's `BlobPropagationInput`, and the
  indexer. The context is optional at the storage interface so other
  backends are unaffected; `IpfsStorage` asserts its presence at runtime.
  `finalize` is always sent as `false` since epoch completeness can't be
  known per blob.

  IPFS can now be selected as `PRIMARY_BLOB_STORAGE` (it was previously
  rejected as write-incapable). The write endpoint lives at a different
  base URL than the read gateway, so a new `IPFS_STORAGE_IPLD_URL` env var
  configures it; it's passed to `IpfsStorage` as a dedicated `ipldUrl` and
  is required when IPFS is the primary storage.

  `IpfsStorage`'s health check now targets the blobscan-ipld service's
  `/readyz` endpoint when a write URL (`ipldUrl`) is configured, since that
  service owns the kubo client and the write path; read-only deployments
  (gateway only) still probe the IPFS gateway directly.

### Patch Changes

- Updated dependencies [[`74b33ba`](https://github.com/Blobscan/blobscan/commit/74b33ba464a10b31127a1f395ff67ee585e2e70a)]:
  - @blobscan/blob-storage-manager@0.12.0
  - @blobscan/blob-propagator@0.9.0
  - @blobscan/db@0.29.0
  - @blobscan/env@0.4.0
  - @blobscan/rollups@0.7.0

## 0.36.0

### Minor Changes

- [#996](https://github.com/Blobscan/blobscan/pull/996) [`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901) Thanks [@PJColombo](https://github.com/PJColombo)! - Add an `epoch` field to blocks

  Track the consensus-layer epoch for each block. The indexer derives the
  epoch from the block slot (`floor(slot / slotsPerEpoch)`, via the new
  `Chain.getEpochBySlot` helper) and stores it on the block row, the block
  API responses now return it, and the block details page displays it. The
  column is nullable for now so existing rows can be backfilled in a
  follow-up before it's made non-nullable; until then the web falls back to
  deriving the epoch from the slot.

### Patch Changes

- Updated dependencies [[`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901)]:
  - @blobscan/chains@0.5.0
  - @blobscan/db@0.28.0
  - @blobscan/blob-propagator@0.8.0
  - @blobscan/blob-storage-manager@0.11.0
  - @blobscan/rollups@0.6.0

## 0.35.0

### Minor Changes

- [#985](https://github.com/Blobscan/blobscan/pull/985) [`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add IPFS storage provider backed by blobscan-ipld

  Add a read-only IpfsStorage backend that retrieves blobs from a
  configurable IPFS gateway. CID references are registered externally
  via a new POST /blobs/ipfs-references endpoint,
  following the same pattern as the existing WeaveVM integration.
  Introduces a dedicated `ipfs` service auth role and
  IPFS_STORAGE_ENABLED / IPFS_STORAGE_GATEWAY_URL / IPFS_STORAGE_API_KEY /
  IPFS_API_KEY env vars.

### Patch Changes

- Updated dependencies [[`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264), [`4541f90`](https://github.com/Blobscan/blobscan/commit/4541f904031ffbcdde29c6cded0aa173efc65251)]:
  - @blobscan/blob-storage-manager@0.10.0
  - @blobscan/db@0.27.0
  - @blobscan/blob-propagator@0.7.0
  - @blobscan/rollups@0.5.0

## 0.34.0

### Minor Changes

- [#987](https://github.com/Blobscan/blobscan/pull/987) [`7eb4941`](https://github.com/Blobscan/blobscan/commit/7eb494149a56764148cbca2271c9a05586781564) Thanks [@PJColombo](https://github.com/PJColombo)! - Centralized blob signed URL resolution into a `withBlobSignedUrls` tRPC middleware. Transaction and block endpoints now return signed URLs for blob data storage references (previously only the blob endpoints did), falling back to the plain stored URL when signing is unavailable. Added the `GOOGLE_STORAGE_SIGNED_URLS_ENABLED` env var to the web app.

- [#981](https://github.com/Blobscan/blobscan/pull/981) [`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add support for Google Cloud Storage signed URLs in blob API responses. When `GOOGLE_STORAGE_SIGNED_URLS_ENABLED` is set to `true`, the API returns time-limited signed URLs (1 hour) instead of public URLs for blobs stored in GCS, allowing private buckets to be used without exposing objects publicly. Defaults to `false`.

  **Heads-up — production rollout:** Blobscan-hosted instances will enable this flag in production to reduce egress costs from public-bucket traffic. Self-hosted operators relying on stable public URLs (e.g. external caches, third-party integrations) should keep `GOOGLE_STORAGE_SIGNED_URLS_ENABLED=false` and be aware that signed URLs expire after 1 hour.

  **Required permission:** the service account must have `roles/storage.objectViewer` (or equivalent signing permission) on the bucket. Without it, signing fails per request and the API logs an error and falls back to the original URL.

### Patch Changes

- Updated dependencies [[`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500)]:
  - @blobscan/blob-storage-manager@0.9.0
  - @blobscan/env@0.3.0
  - @blobscan/blob-propagator@0.6.6

## 0.33.1

### Patch Changes

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue on block fetcher procedure where hex values were being wrongly considered block numbers

- Updated dependencies [[`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c)]:
  - @blobscan/db@0.26.1

## 0.33.0

### Minor Changes

- [#950](https://github.com/Blobscan/blobscan/pull/950) [`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `category` filter query param to `categories`

## 0.32.0

### Minor Changes

- [#945](https://github.com/Blobscan/blobscan/pull/945) [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the timeseries procedure response by nesting `type` and `name` fields into a new `dimension` object field

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed stats query param to metrics

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed daily stats procedure to timeseries

- [#942](https://github.com/Blobscan/blobscan/pull/942) [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Reduced daily stats procedure response size

- [#943](https://github.com/Blobscan/blobscan/pull/943) [`6617338`](https://github.com/Blobscan/blobscan/commit/66173389e9c61e845d71aa01191d59469cbf039d) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped unused stats-by-entity trpc procedures

- [#945](https://github.com/Blobscan/blobscan/pull/945) [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec) Thanks [@PJColombo](https://github.com/PJColombo)! - Restructured the overall stats response. The `category` and `rollup` fields are now grouped under a `dimension` object, distinct from `metrics` and `updatedAt`

### Patch Changes

- [#944](https://github.com/Blobscan/blobscan/pull/944) [`3032c6c`](https://github.com/Blobscan/blobscan/commit/3032c6cbb210b58cd7eda703210c0b8712711c8f) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed overall stats procedure

- [#938](https://github.com/Blobscan/blobscan/pull/938) [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082) Thanks [@PJColombo](https://github.com/PJColombo)! - Enforced page query parameter to be greater than 0

- [#946](https://github.com/Blobscan/blobscan/pull/946) [`698d943`](https://github.com/Blobscan/blobscan/commit/698d9438c035a5a9944b01d203e041faaee8231c) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where `getOverall` procedure was missing the input zod validator

- Updated dependencies [[`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082)]:
  - @blobscan/rollups@0.4.2
  - @blobscan/dayjs@0.1.1

## 0.31.2

### Patch Changes

- Updated dependencies [[`fea097f`](https://github.com/Blobscan/blobscan/commit/fea097f1ba88dae6639a93f975a19dea7ce16107)]:
  - @blobscan/db@0.26.0
  - @blobscan/blob-propagator@0.6.5
  - @blobscan/rollups@0.4.1

## 0.31.1

### Patch Changes

- [#918](https://github.com/Blobscan/blobscan/pull/918) [`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated rollup registry usages

- Updated dependencies [[`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4), [`1e87f0e`](https://github.com/Blobscan/blobscan/commit/1e87f0ec6a9c94adb4fbecea7e6780f1ea1ff4ad), [`52ed449`](https://github.com/Blobscan/blobscan/commit/52ed449be8721dcf9352a9222cf087be2e6ba6bc)]:
  - @blobscan/rollups@0.4.0
  - @blobscan/db@0.25.0
  - @blobscan/blob-propagator@0.6.4

## 0.31.0

### Minor Changes

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated all network blob params calls

### Patch Changes

- [#915](https://github.com/Blobscan/blobscan/pull/915) [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `network-blob-config` package to `chains

- Updated dependencies [[`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9)]:
  - @blobscan/chains@0.4.0
  - @blobscan/db@0.24.0
  - @blobscan/blob-propagator@0.6.3
  - @blobscan/rollups@0.3.9

## 0.30.2

### Patch Changes

- [#903](https://github.com/Blobscan/blobscan/pull/903) [`779fafa`](https://github.com/Blobscan/blobscan/commit/779fafafc590ff2b0e98d72feb3af003095a8cf6) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the blob response incorrectly included the transaction index instead of the actual blob index

- Updated dependencies [[`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c), [`96fd3b9`](https://github.com/Blobscan/blobscan/commit/96fd3b9ba660f48b3329ba019abd244fe9d82c9c), [`5f30a43`](https://github.com/Blobscan/blobscan/commit/5f30a435c2ded5d3c36b3c39b88ca8a582f19def)]:
  - @blobscan/db@0.23.0
  - @blobscan/blob-propagator@0.6.2
  - @blobscan/logger@0.1.4
  - @blobscan/rollups@0.3.8

## 0.30.1

### Patch Changes

- [#901](https://github.com/Blobscan/blobscan/pull/901) [`04dd07c`](https://github.com/Blobscan/blobscan/commit/04dd07cc5fb03a38a0abc98ea4444bcf29b53d98) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the app state wasn't being returned if the blob storage state is absent

- Updated dependencies [[`4a98059`](https://github.com/Blobscan/blobscan/commit/4a98059612e27be8faa63c3110d530d8b5fbca3a)]:
  - @blobscan/db@0.22.1

## 0.30.0

### Minor Changes

- [#898](https://github.com/Blobscan/blobscan/pull/898) [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a procedure to fetch a transaction adjacent to another made by the same sender

- [#898](https://github.com/Blobscan/blobscan/pull/898) [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3) Thanks [@PJColombo](https://github.com/PJColombo)! - Added procedure to fetch a block adjacent to another

### Patch Changes

- [#896](https://github.com/Blobscan/blobscan/pull/896) [`606c2c0`](https://github.com/Blobscan/blobscan/commit/606c2c0faa054be1848f89901c25b4f70196f396) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated indexing procedure to throw an error if it gets called without a blob propagator

## 0.29.0

### Minor Changes

- [#825](https://github.com/Blobscan/blobscan/pull/825) [`5df65d3`](https://github.com/Blobscan/blobscan/commit/5df65d3387b2e66ef40aa941aebcd2f239405874) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added procedures to retrieve and update the logger's level

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed block response field `blobBaseFees` to `blobGasBaseFee`

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Allowed passing chain ID and service keys when creating tRPC context

### Patch Changes

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Use prisma extension functions to compute extra fields instead of calculating them at api level

- [#895](https://github.com/Blobscan/blobscan/pull/895) [`c497d51`](https://github.com/Blobscan/blobscan/commit/c497d51241512dc5c09f19cba65f0424295e146a) Thanks [@PJColombo](https://github.com/PJColombo)! - Cached daily stats responses

- Updated dependencies [[`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b)]:
  - @blobscan/db@0.22.0
  - @blobscan/blob-propagator@0.6.1
  - @blobscan/rollups@0.3.7

## 0.28.1

### Patch Changes

- Updated dependencies [[`64ac4eb`](https://github.com/Blobscan/blobscan/commit/64ac4eb9a5b832e8b68c580c179d1c83f291f6cc)]:
  - @blobscan/blob-propagator@0.6.0

## 0.28.0

### Minor Changes

- [#878](https://github.com/Blobscan/blobscan/pull/878) [`3fe35fe`](https://github.com/Blobscan/blobscan/commit/3fe35fe61eb3d2bae5f37e79b9a3921c7e59ba5a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for retrieving latest and oldest block

### Patch Changes

- Updated dependencies [[`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad), [`3fe35fe`](https://github.com/Blobscan/blobscan/commit/3fe35fe61eb3d2bae5f37e79b9a3921c7e59ba5a), [`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad), [`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad)]:
  - @blobscan/blob-propagator@0.5.1
  - @blobscan/db@0.21.0
  - @blobscan/rollups@0.3.6

## 0.27.0

### Minor Changes

- [#861](https://github.com/Blobscan/blobscan/pull/861) [`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob usage size

### Patch Changes

- Updated dependencies [[`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4)]:
  - @blobscan/db@0.20.0
  - @blobscan/blob-propagator@0.4.2
  - @blobscan/rollups@0.3.5

## 0.26.0

### Minor Changes

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob gas price in USD and blob base fee and fee in USD fields to block response

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob base and max USD fee fields to tx response

### Patch Changes

- Updated dependencies [[`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b)]:
  - @blobscan/db@0.19.0
  - @blobscan/blob-propagator@0.4.1
  - @blobscan/rollups@0.3.4

## 0.25.0

### Minor Changes

- [#852](https://github.com/Blobscan/blobscan/pull/852) [`bd0efa3`](https://github.com/Blobscan/blobscan/commit/bd0efa3d3e3ee46305e45cac552c238d0568b6fa) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated search procedure to return additional data such as block timestamp, block hash, blob commitment, block proof and rollup

## 0.24.2

### Patch Changes

- [#849](https://github.com/Blobscan/blobscan/pull/849) [`d8b5340`](https://github.com/Blobscan/blobscan/commit/d8b53406065211ddda568eb9b20204306e30fcc0) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the blob data url for swarm storage references wasn't being built with the correct base url

## 0.24.1

### Patch Changes

- [#842](https://github.com/Blobscan/blobscan/pull/842) [`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where blob index was being overwritten by transaction index when returning a single blob

- [#839](https://github.com/Blobscan/blobscan/pull/839) [`5c786c5`](https://github.com/Blobscan/blobscan/commit/5c786c5c521a7f44f8bc88d5622fc26f311a2dfb) Thanks [@PJColombo](https://github.com/PJColombo)! - Sorted blob data storage references in blob response

- Updated dependencies [[`3518952`](https://github.com/Blobscan/blobscan/commit/3518952f41d9c0a221e30c33a58578dde6fd1ed9)]:
  - @blobscan/blob-propagator@0.4.0

## 0.24.0

### Minor Changes

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed exposed singleton instance of Blob Propagator; consumers must now instantiate it manually

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added separate router entrypoints for Web and REST API apps

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed exposed singleton instance of Blob Storage Manager; consumers must now instantiate it manually

### Patch Changes

- [#814](https://github.com/Blobscan/blobscan/pull/814) [`095564d`](https://github.com/Blobscan/blobscan/commit/095564d18b1200243ea272df1be55c4567978834) Thanks [@xFJA](https://github.com/xFJA)! - Updated Chunkstorm endpoint

- Updated dependencies [[`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`f64d961`](https://github.com/Blobscan/blobscan/commit/f64d961a166cc6fe4ae9397d2d54b24c3764f13d), [`a550799`](https://github.com/Blobscan/blobscan/commit/a550799462d4d657ef6e1f50155c3efe55e39759), [`52b89d6`](https://github.com/Blobscan/blobscan/commit/52b89d6a90200eea5647c49bb5fba8c0b0ff1529)]:
  - @blobscan/blob-propagator@0.3.0
  - @blobscan/chains@0.3.0
  - @blobscan/env@0.2.0
  - @blobscan/db@0.18.1
  - @blobscan/logger@0.1.3
  - @blobscan/open-telemetry@0.0.10

## 0.23.0

### Minor Changes

- [#781](https://github.com/Blobscan/blobscan/pull/781) [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced `category` and `rollup` query parameters to daily and overall stats procedures for filtering stats and metrics

- [#685](https://github.com/Blobscan/blobscan/pull/685) [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added procedure to retrieve overall app state (eth usd prices, sync state and latest block)

- [#685](https://github.com/Blobscan/blobscan/pull/685) [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added eth price retrieval procedure

- [#781](https://github.com/Blobscan/blobscan/pull/781) [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2) Thanks [@PJColombo](https://github.com/PJColombo)! - Updates overall stats procedures to to return a set of overall stats elements instead of a single item.

### Patch Changes

- [#802](https://github.com/Blobscan/blobscan/pull/802) [`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved daily stats sampling fetching performance

- [#802](https://github.com/Blobscan/blobscan/pull/802) [`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e) Thanks [@PJColombo](https://github.com/PJColombo)! - Returned full amount of daily stats when the number of requested stats is limited

- Updated dependencies [[`ec6f24f`](https://github.com/Blobscan/blobscan/commit/ec6f24f9a24114be0fd973f30eb1d67b683e0f73), [`9a78399`](https://github.com/Blobscan/blobscan/commit/9a783998bac9c6e9f929a89f0e685b8745edd3ac), [`052da7e`](https://github.com/Blobscan/blobscan/commit/052da7e93a3c3289ec67097b8f8bc34315d84b2e)]:
  - @blobscan/blob-storage-manager@0.5.0
  - @blobscan/chains@0.2.0
  - @blobscan/db@0.18.0
  - @blobscan/blob-propagator@0.2.13
  - @blobscan/rollups@0.3.3

## 0.22.0

### Minor Changes

- [#791](https://github.com/Blobscan/blobscan/pull/791) [`969ab8f`](https://github.com/Blobscan/blobscan/commit/969ab8f757b77698ebd855425541ef209295d3c8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob storage references field to block and transaction API responses by default

## 0.21.0

### Minor Changes

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added API key authentication to the `getBlobDataByBlobId` procedure

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Dropped the blob data field from API responses to reduce payload size

- [#743](https://github.com/Blobscan/blobscan/pull/743) [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92) Thanks [@PJColombo](https://github.com/PJColombo)! - Added missing transaction gas fee fields (blob gas base fee, blob gas max fee, and blob as calldata gas fee) to the expanded transaction object in the blob RPC procedures

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Updated `getBlobDataByBlobId` procedure to retrieve blob data from the database only.

- [#743](https://github.com/Blobscan/blobscan/pull/743) [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved transaction RPC procedures to return a parsed decodedFields object instead of a stringified version

- [#762](https://github.com/Blobscan/blobscan/pull/762) [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Dropped `blob_data` value from expand query param

- [#743](https://github.com/Blobscan/blobscan/pull/743) [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92) Thanks [@PJColombo](https://github.com/PJColombo)! - Returned all Prisma DecimalJS fields as bigints across all procedures

### Patch Changes

- Updated dependencies [[`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92)]:
  - @blobscan/db@0.17.0
  - @blobscan/blob-propagator@0.2.12
  - @blobscan/blob-storage-manager@0.4.4
  - @blobscan/rollups@0.3.2

## 0.20.0

### Minor Changes

- [#732](https://github.com/Blobscan/blobscan/pull/732) [`b6217e8`](https://github.com/Blobscan/blobscan/commit/b6217e810f77d105df356b866d5df432a96d88ab) Thanks [@xFJA](https://github.com/xFJA)! - Added stat endpoint to return blobs per rollup data.

### Patch Changes

- Updated dependencies [[`29b205a`](https://github.com/Blobscan/blobscan/commit/29b205a0e096a7cf42f26554c2f4818c94303295)]:
  - @blobscan/db@0.16.0
  - @blobscan/blob-propagator@0.2.11
  - @blobscan/blob-storage-manager@0.4.3
  - @blobscan/rollups@0.3.1

## 0.19.0

### Minor Changes

- [#730](https://github.com/Blobscan/blobscan/pull/730) [`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added following rollups: abstract, aevo, ancient8, arenaz, bob, debankchain, ethernity, fraxtal, fuel, hashkey, hemi, hypr, infinaeon, ink, karak, kinto, lambda, lisk, manta, mantle, metamail, metis, mint, morph, nal, nanonnetwork, opbnb, optopia, orderly, pandasea, parallel, phala, polynomial, r0ar, race, rari, shape, snaxchain, soneium, superlumio, superseed, swanchain, swellchain, unichain, world, xga, zeronetwork and zircuit

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the `category` field from the `Transaction` model and now derive its value from the `rollup` field

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `category` from `Transaction` model and computed it from `rollup` field

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Reallocated the `rollup` field from the `Transaction` model to the `Address` model

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `AddressCategoryInfo` and added its columns to `Address` model

### Patch Changes

- Updated dependencies [[`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf)]:
  - @blobscan/rollups@0.3.0
  - @blobscan/db@0.15.0
  - @blobscan/blob-propagator@0.2.10
  - @blobscan/blob-storage-manager@0.4.2

## 0.18.1

### Patch Changes

- [#722](https://github.com/Blobscan/blobscan/pull/722) [`1ab2c7f`](https://github.com/Blobscan/blobscan/commit/1ab2c7fddce9883b81387bce0e11ac8104c7d983) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed `sort` query param from `getBySlot` procedure

## 0.18.0

### Minor Changes

- [#721](https://github.com/Blobscan/blobscan/pull/721) [`242af90`](https://github.com/Blobscan/blobscan/commit/242af90b145ec95277172dc1a74ebb222231e58a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added last upper synced block root and block slot fields

- [#700](https://github.com/Blobscan/blobscan/pull/700) [`b90971b`](https://github.com/Blobscan/blobscan/commit/b90971b1415e32c23c530feff1fc2dd1560d377d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for fetching blocks by slot

- [#713](https://github.com/Blobscan/blobscan/pull/713) [`27cddc4`](https://github.com/Blobscan/blobscan/commit/27cddc45aeb593d1dd9a1c693d5bfe69b6569f9a) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed and modified handleReorgedSlots to handleReorg, which now receives a set of rewinded and forwarded block hashes.

### Patch Changes

- [#695](https://github.com/Blobscan/blobscan/pull/695) [`9f88066`](https://github.com/Blobscan/blobscan/commit/9f88066f7445d3bfddc9088fe7078a9d53d9828e) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added sorting option to the getDailyStats API endpoint

- [#658](https://github.com/Blobscan/blobscan/pull/658) [`95f8043`](https://github.com/Blobscan/blobscan/commit/95f8043f253e83d37e224ccfd63f4c61088af4c2) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Removed auto-completion logic for hashes in Optimism decoded fields retrieval

- Updated dependencies [[`242af90`](https://github.com/Blobscan/blobscan/commit/242af90b145ec95277172dc1a74ebb222231e58a)]:
  - @blobscan/db@0.14.0
  - @blobscan/blob-propagator@0.2.9
  - @blobscan/blob-storage-manager@0.4.1
  - @blobscan/rollups@0.2.3

## 0.17.1

### Patch Changes

- [#689](https://github.com/Blobscan/blobscan/pull/689) [`a04245e`](https://github.com/Blobscan/blobscan/commit/a04245e23afe8e783ed8be81c34b98e6f5fc02b0) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for parameterizing the WeaveVm blob data storage reference base URL

## 0.17.0

### Minor Changes

- [#681](https://github.com/Blobscan/blobscan/pull/681) [`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Weavevm blob storage support

- [#683](https://github.com/Blobscan/blobscan/pull/683) [`6a06872`](https://github.com/Blobscan/blobscan/commit/6a06872d13de893f821200b3541567b413916c9a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a protected procedure to upsert weaveVM blob storage references

### Patch Changes

- Updated dependencies [[`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202), [`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256), [`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202)]:
  - @blobscan/db@0.13.0
  - @blobscan/blob-storage-manager@0.4.0
  - @blobscan/env@0.1.0
  - @blobscan/blob-propagator@0.2.8
  - @blobscan/rollups@0.2.2
  - @blobscan/logger@0.1.2
  - @blobscan/open-telemetry@0.0.9

## 0.16.0

### Minor Changes

- [#623](https://github.com/Blobscan/blobscan/pull/623) [`025484b`](https://github.com/Blobscan/blobscan/commit/025484be6b12344cfa5a40cda963827aa60cb1e3) Thanks [@xFJA](https://github.com/xFJA)! - Added transaction category column to blob data.

- [#637](https://github.com/Blobscan/blobscan/pull/637) [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca) Thanks [@xFJA](https://github.com/xFJA)! - Remove nullable rollup value on filters.

- [#637](https://github.com/Blobscan/blobscan/pull/637) [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca) Thanks [@xFJA](https://github.com/xFJA)! - Added 'Category' filter for blobs, blocks and transactions.

### Patch Changes

- [#643](https://github.com/Blobscan/blobscan/pull/643) [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where blocks flagged as reorged remained marked as reorged after being reindexed

- Updated dependencies [[`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`6512745`](https://github.com/Blobscan/blobscan/commit/6512745dc20949837a37aa923766f8b7effd6816), [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea), [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea)]:
  - @blobscan/db@0.12.0
  - @blobscan/blob-propagator@0.2.7
  - @blobscan/blob-storage-manager@0.3.7
  - @blobscan/rollups@0.2.1

## 0.15.0

### Minor Changes

- [#592](https://github.com/Blobscan/blobscan/pull/592) [`76bd799`](https://github.com/Blobscan/blobscan/commit/76bd7990ea36b2826924cdbec6ddc660e96b1a17) Thanks [@xFJA](https://github.com/xFJA)! - Added the possibility to filter by multiple `from` addresses

## 0.14.0

### Minor Changes

- [#529](https://github.com/Blobscan/blobscan/pull/529) [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Displayed Optimism decoded blob data

### Patch Changes

- [#590](https://github.com/Blobscan/blobscan/pull/590) [`dd75d56`](https://github.com/Blobscan/blobscan/commit/dd75d56d8ce2ef881c55ac843d9e9937939d671b) Thanks [@PJColombo](https://github.com/PJColombo)! - Optimized element count performance by retrieving pre-calculated values from the stats table when filtering by rollup, date, or with no filters applied

- Updated dependencies [[`c3cfd46`](https://github.com/Blobscan/blobscan/commit/c3cfd46cfe65c35ef2bfa0464951cdd78c1a51b8), [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc)]:
  - @blobscan/rollups@0.2.0
  - @blobscan/db@0.11.0
  - @blobscan/blob-propagator@0.2.6
  - @blobscan/blob-storage-manager@0.3.6

## 0.13.0

### Minor Changes

- [#551](https://github.com/Blobscan/blobscan/pull/551) [`7240bba`](https://github.com/Blobscan/blobscan/commit/7240bba44dfa65d208cd027d723d9fb7a2f988f7) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `category` column to `Transaction` model

- [#446](https://github.com/Blobscan/blobscan/pull/446) [`c6dba39`](https://github.com/Blobscan/blobscan/commit/c6dba39665ce1df135d1f4b6ae2a324a936370b3) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated the references to now return a URL instead of a URI.

- [#577](https://github.com/Blobscan/blobscan/pull/577) [`dc3afe7`](https://github.com/Blobscan/blobscan/commit/dc3afe795cebba83d7637f4c2866aafbcf009309) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced a new query parameter, count, that allows consumers to enable item counting in all procedures for retrieving blobs, blocks, and transactions.

- [#470](https://github.com/Blobscan/blobscan/pull/470) [`4bc7884`](https://github.com/Blobscan/blobscan/commit/4bc78848b57d2c2cfe6053a34ec2bc3e85cacfcf) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added procedure to get the latest block

- [#576](https://github.com/Blobscan/blobscan/pull/576) [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for category and rollup aggregations

- [#447](https://github.com/Blobscan/blobscan/pull/447) [`a84b544`](https://github.com/Blobscan/blobscan/commit/a84b5443b32e5a5cea76cedb2ba50c11742f24a7) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `getBlobDataByBlobId` procedure

- [#581](https://github.com/Blobscan/blobscan/pull/581) [`bd8a4cb`](https://github.com/Blobscan/blobscan/commit/bd8a4cbb0840780b95c48fbdcaa68c711242558d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added procedures to count total amount of blobs, blocks or txs given a set of filters

### Patch Changes

- [#567](https://github.com/Blobscan/blobscan/pull/567) [`bbf5111`](https://github.com/Blobscan/blobscan/commit/bbf5111afe84d70ada171de191f7095d2af518da) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Fixed pagination count for blob search

- [#532](https://github.com/Blobscan/blobscan/pull/532) [`03fb6b0`](https://github.com/Blobscan/blobscan/commit/03fb6b0d3291a85e80cbdab6cb497b782b17e7e8) Thanks [@PJColombo](https://github.com/PJColombo)! - Corrected the transaction indexing process to resolve the transaction sender instead of the receiver when looking for rollup transactions.

- [#559](https://github.com/Blobscan/blobscan/pull/559) [`3507a88`](https://github.com/Blobscan/blobscan/commit/3507a88edc5a9648664fba59f78481ecdc4ca77b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob gas used to `Transaction` model

- [#584](https://github.com/Blobscan/blobscan/pull/584) [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee) Thanks [@PJColombo](https://github.com/PJColombo)! - Enhanced blob fetching performance by adding sorting based on block timestamps and transaction index

- Updated dependencies [[`7240bba`](https://github.com/Blobscan/blobscan/commit/7240bba44dfa65d208cd027d723d9fb7a2f988f7), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f), [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee), [`3507a88`](https://github.com/Blobscan/blobscan/commit/3507a88edc5a9648664fba59f78481ecdc4ca77b)]:
  - @blobscan/db@0.10.0
  - @blobscan/rollups@0.1.0
  - @blobscan/dayjs@0.1.0
  - @blobscan/blob-propagator@0.2.5
  - @blobscan/blob-storage-manager@0.3.5

## 0.12.0

### Minor Changes

- [#444](https://github.com/Blobscan/blobscan/pull/444) [`8d27043`](https://github.com/Blobscan/blobscan/commit/8d27043ea464c34cfeef29ae996fca0ee6d2c1ab) Thanks [@PJColombo](https://github.com/PJColombo)! - Moved tx rollup, index and blob index field to expandable fields in block retrieval

- [#442](https://github.com/Blobscan/blobscan/pull/442) [`634274b`](https://github.com/Blobscan/blobscan/commit/634274bd0940f081d8faa54fd68a892e450ae7ad) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support to filter entities (blobs, blocks or transactions) by no rollup

### Patch Changes

- Updated dependencies [[`de3ceb5`](https://github.com/Blobscan/blobscan/commit/de3ceb5c9f2130ba407c64effe744f214fd6cad7), [`de3ceb5`](https://github.com/Blobscan/blobscan/commit/de3ceb5c9f2130ba407c64effe744f214fd6cad7)]:
  - @blobscan/db@0.9.0
  - @blobscan/blob-propagator@0.2.4
  - @blobscan/blob-storage-manager@0.3.4

## 0.11.0

### Minor Changes

- [#441](https://github.com/Blobscan/blobscan/pull/441) [`f86465f`](https://github.com/Blobscan/blobscan/commit/f86465f88fb46150b5fbf7623a9d7242c06490c2) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed block timestamp and number from block expanded fields as all entities (transaction and blob) already this block fields

### Patch Changes

- [#439](https://github.com/Blobscan/blobscan/pull/439) [`28a9642`](https://github.com/Blobscan/blobscan/commit/28a96423215afdfeb89850d2ebcb17180f3ff7c4) Thanks [@PJColombo](https://github.com/PJColombo)! - Performed sorting of block's transactions and blobs directly in the db query instead of during serialization

## 0.10.0

### Minor Changes

- [#422](https://github.com/Blobscan/blobscan/pull/422) [`a00fdbb`](https://github.com/Blobscan/blobscan/commit/a00fdbb08a5d17a07e7a4f759572fd598ccf7ce7) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced block number and timestamp columns to the transaction table, enabling faster and more efficient sorting and filtering when retrieving multiple transactions.

- [#415](https://github.com/Blobscan/blobscan/pull/415) [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Dropped average blob size stat

- [#423](https://github.com/Blobscan/blobscan/pull/423) [`e2bc7cc`](https://github.com/Blobscan/blobscan/commit/e2bc7ccb0cedf74fd1811f6ba76f672d67218e84) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced block number and timestamp fields to the `BlobsOnTransactions` model, enabling faster and more efficient sorting and filtering when retrieving multiple blobs.

- [#424](https://github.com/Blobscan/blobscan/pull/424) [`097f5d5`](https://github.com/Blobscan/blobscan/commit/097f5d5be60a2bfb82faf8731e1901144abf125a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added transaction index

### Patch Changes

- [#412](https://github.com/Blobscan/blobscan/pull/412) [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replaced local environment variables with the `@blobscan/env` package

- [#424](https://github.com/Blobscan/blobscan/pull/424) [`89d80a8`](https://github.com/Blobscan/blobscan/commit/89d80a83257659074c6e3da2e4dfb0f87842a5b8) Thanks [@PJColombo](https://github.com/PJColombo)! - Changed the sorting criteria for transactions and blobs within the same block to index-based instead of hash-based

- Updated dependencies [[`a00fdbb`](https://github.com/Blobscan/blobscan/commit/a00fdbb08a5d17a07e7a4f759572fd598ccf7ce7), [`3e15dd1`](https://github.com/Blobscan/blobscan/commit/3e15dd1bc074cde951aedf307fdbdb668bcc081b), [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735), [`28da372`](https://github.com/Blobscan/blobscan/commit/28da372f217ce44cb7e16cd02bcc02633576879a), [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae), [`cd96277`](https://github.com/Blobscan/blobscan/commit/cd96277acf3a2e25f6ca1332fc66283cfd95f673), [`363a5aa`](https://github.com/Blobscan/blobscan/commit/363a5aae45e087b8938325a472e2c1c1dcfde42d), [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae), [`e2bc7cc`](https://github.com/Blobscan/blobscan/commit/e2bc7ccb0cedf74fd1811f6ba76f672d67218e84), [`097f5d5`](https://github.com/Blobscan/blobscan/commit/097f5d5be60a2bfb82faf8731e1901144abf125a)]:
  - @blobscan/db@0.8.0
  - @blobscan/blob-storage-manager@0.3.3
  - @blobscan/blob-propagator@0.2.3
  - @blobscan/open-telemetry@0.0.8
  - @blobscan/logger@0.1.1

## 0.9.2

### Patch Changes

- [#407](https://github.com/Blobscan/blobscan/pull/407) [`274e838`](https://github.com/Blobscan/blobscan/commit/274e838c71e7364068cc4c156e2f310cb58122ee) Thanks [@PJColombo](https://github.com/PJColombo)! - Ensure `transactions` and `blobs` input are not empty on `indexData` procedure

- [#407](https://github.com/Blobscan/blobscan/pull/407) [`274e838`](https://github.com/Blobscan/blobscan/commit/274e838c71e7364068cc4c156e2f310cb58122ee) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved issue where the reorg handling procedure wasn't processing db operation results correctly

- Updated dependencies [[`4ff5c4d`](https://github.com/Blobscan/blobscan/commit/4ff5c4d720463fd607a32fe35466a3e0dad045f9)]:
  - @blobscan/db@0.7.0
  - @blobscan/blob-propagator@0.2.2
  - @blobscan/blob-storage-manager@0.3.2

## 0.9.1

### Patch Changes

- [#401](https://github.com/Blobscan/blobscan/pull/401) [`2d59e7a`](https://github.com/Blobscan/blobscan/commit/2d59e7a62ac5167f8bd458df68acbc21fdac4e52) Thanks [@PJColombo](https://github.com/PJColombo)! - Enhanced blob data retrieval by trying to fetch data by versioned hash and/or blob data storage references

## 0.9.0

### Minor Changes

- [#398](https://github.com/Blobscan/blobscan/pull/398) [`9d2e6ac`](https://github.com/Blobscan/blobscan/commit/9d2e6aca545a3dde9be5742afbe71b12d675420c) Thanks [@0xGabi](https://github.com/0xGabi)! - Added sepolia new rollups

### Patch Changes

- Updated dependencies [[`9d2e6ac`](https://github.com/Blobscan/blobscan/commit/9d2e6aca545a3dde9be5742afbe71b12d675420c), [`fad721d`](https://github.com/Blobscan/blobscan/commit/fad721de28cb131ed988a1f2333d7b35e8261df2), [`c4c94f4`](https://github.com/Blobscan/blobscan/commit/c4c94f453146beefe853dfedf8681db472155c34), [`fad721d`](https://github.com/Blobscan/blobscan/commit/fad721de28cb131ed988a1f2333d7b35e8261df2), [`4aa1198`](https://github.com/Blobscan/blobscan/commit/4aa1198d2f3d4387f9cabb2b791a7a2b8b863938)]:
  - @blobscan/db@0.6.0
  - @blobscan/blob-storage-manager@0.3.1
  - @blobscan/blob-propagator@0.2.1

## 0.8.1

### Patch Changes

- [#380](https://github.com/Blobscan/blobscan/pull/380) [`737272d`](https://github.com/Blobscan/blobscan/commit/737272d6312bd478b1662133b875b50457694f10) Thanks [@PJColombo](https://github.com/PJColombo)! - Enhanced the indexing procedure to be idempotent, allowing for re-propagation of already-indexed blob data

- [#395](https://github.com/Blobscan/blobscan/pull/395) [`ffbb8e6`](https://github.com/Blobscan/blobscan/commit/ffbb8e6074878e30c9aa5ac8e774dbbb8060fb96) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved error handling by surfacing causes of context creation failures

- [#359](https://github.com/Blobscan/blobscan/pull/359) [`57723f3`](https://github.com/Blobscan/blobscan/commit/57723f351f4a63a5b86558e447ee5d6fe2f947c8) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed blob propagator import

- [#387](https://github.com/Blobscan/blobscan/pull/387) [`1cce838`](https://github.com/Blobscan/blobscan/commit/1cce8387e28488946b83c5a8a36a2e0db1d595c9) Thanks [@0xGabi](https://github.com/0xGabi)! - Added new rollup addresses to indexer

- [#359](https://github.com/Blobscan/blobscan/pull/359) [`d7a760d`](https://github.com/Blobscan/blobscan/commit/d7a760da302ce01f1f6f1072d98a10cc100dc1f5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for retrieving blob data by hash in addition to by its references.

- Updated dependencies [[`0a61aec`](https://github.com/Blobscan/blobscan/commit/0a61aec545fa1b3b7a44b2a7c9e9a8e8250c1362), [`67a7472`](https://github.com/Blobscan/blobscan/commit/67a7472e14e4488a9425016e11fd52f963b570ef), [`b1141b1`](https://github.com/Blobscan/blobscan/commit/b1141b1ca369ee8c3d02c4cb3dd4e47ebca08120), [`72e4b96`](https://github.com/Blobscan/blobscan/commit/72e4b963e2e735156032467554e6cc3cd311097e), [`ba066e0`](https://github.com/Blobscan/blobscan/commit/ba066e0db6b19ae1056ecc17c3b42acc64627a7f), [`52804b1`](https://github.com/Blobscan/blobscan/commit/52804b1a71c645242719230b3d68240b6a30687a), [`40824c2`](https://github.com/Blobscan/blobscan/commit/40824c26f6d8a360592c812bd1afe505d9fc4f6d), [`7bb6f49`](https://github.com/Blobscan/blobscan/commit/7bb6f4912c89d0dd436e325677c801200e32edba), [`514784a`](https://github.com/Blobscan/blobscan/commit/514784a743937dc2d1af1ed533e90fef3b3aa057), [`a5bc257`](https://github.com/Blobscan/blobscan/commit/a5bc257090fd6c832b3379b56281c82db5936a01), [`5ffb8ca`](https://github.com/Blobscan/blobscan/commit/5ffb8ca355bfcd02393a3b40e89b9d7a1a5a05e8), [`89df217`](https://github.com/Blobscan/blobscan/commit/89df217e817727a710a7c3217ad7be4750de93ce), [`95fbf74`](https://github.com/Blobscan/blobscan/commit/95fbf7471f5e5cacec7513f0736a70a18f971ce1), [`7c95fdd`](https://github.com/Blobscan/blobscan/commit/7c95fddb50e4939844a933ded836916792e07323), [`d7a760d`](https://github.com/Blobscan/blobscan/commit/d7a760da302ce01f1f6f1072d98a10cc100dc1f5), [`db1d90a`](https://github.com/Blobscan/blobscan/commit/db1d90a95ebd633620c667d96c42a6a2ea6ef814), [`d42f1a9`](https://github.com/Blobscan/blobscan/commit/d42f1a9e7dffc5a204c067251947db25cdbc3cf1), [`db42b53`](https://github.com/Blobscan/blobscan/commit/db42b539582d2b9a19339bd3b9b610d5d90b71b9), [`7e2d4d0`](https://github.com/Blobscan/blobscan/commit/7e2d4d0f601127c00ade2f01e4936579463230fd), [`40824c2`](https://github.com/Blobscan/blobscan/commit/40824c26f6d8a360592c812bd1afe505d9fc4f6d), [`b4e8d2c`](https://github.com/Blobscan/blobscan/commit/b4e8d2cd63d4f2b307f21848c23da14acc265ab0), [`0570eee`](https://github.com/Blobscan/blobscan/commit/0570eee9a4d30f5c07cef177ba79cd1798992761)]:
  - @blobscan/logger@0.1.0
  - @blobscan/blob-storage-manager@0.3.0
  - @blobscan/zod@0.1.0
  - @blobscan/blob-propagator@0.2.0
  - @blobscan/db@0.5.0
  - @blobscan/open-telemetry@0.0.7

## 0.8.0

### Minor Changes

- [#358](https://github.com/Blobscan/blobscan/pull/358) [`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added file system blob storage

### Patch Changes

- Updated dependencies [[`b50d0be`](https://github.com/Blobscan/blobscan/commit/b50d0be3ca660eb8d0c46df2e6f3b9d5d212b4b4), [`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8)]:
  - @blobscan/blob-storage-manager@0.2.0
  - @blobscan/blob-propagator@0.1.0
  - @blobscan/db@0.4.0

## 0.7.0

### Minor Changes

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`206612c`](https://github.com/Blobscan/blobscan/commit/206612c839226972dcac39903e2f327a3207c456) Thanks [@PJColombo](https://github.com/PJColombo)! - Added address filter search query

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support to filter results by rollup, slot range and block number range

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`3828885`](https://github.com/Blobscan/blobscan/commit/38288856af47de5573b64feeb82c7c9e05b91339) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support to filter blobs, blocks and transactions by date range

- [#362](https://github.com/Blobscan/blobscan/pull/362) [`4ebf184`](https://github.com/Blobscan/blobscan/commit/4ebf184cbb928a510a0ec201869a9413787a0036) Thanks [@0xGabi](https://github.com/0xGabi)! - Added blob storage state router

- [#345](https://github.com/Blobscan/blobscan/pull/345) [`b2d1e16`](https://github.com/Blobscan/blobscan/commit/b2d1e16456321c9ab5420114e93173cdaf27d938) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob as calldata gas fee field to returned transaction resource

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`aeaae7f`](https://github.com/Blobscan/blobscan/commit/aeaae7fdfe1dc800955643fe651cd264a6676b6c) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support to expanding linked resources within a resource via a new `expand` search param

- [#343](https://github.com/Blobscan/blobscan/pull/343) [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for sorting results in ascending (asc) and descending (desc) order

## 0.6.0

### Minor Changes

- [#355](https://github.com/Blobscan/blobscan/pull/355) [`37539a6`](https://github.com/Blobscan/blobscan/commit/37539a6881e1cffe2cd3e7ef6f1686e6d6f39bd7) Thanks [@0xGabi](https://github.com/0xGabi)! - Added new procedure to fetch swarm state

### Patch Changes

- Updated dependencies [[`37539a6`](https://github.com/Blobscan/blobscan/commit/37539a6881e1cffe2cd3e7ef6f1686e6d6f39bd7)]:
  - @blobscan/blob-storage-manager@0.1.0
  - @blobscan/blob-propagator@0.0.9

## 0.5.4

### Patch Changes

- Updated dependencies [[`fc6298f`](https://github.com/Blobscan/blobscan/commit/fc6298fcbdc17b89bd0289ddd1f8d252870cd402)]:
  - @blobscan/blob-storage-manager@0.0.8
  - @blobscan/blob-propagator@0.0.8

## 0.5.3

### Patch Changes

- [#349](https://github.com/Blobscan/blobscan/pull/349) [`f138c01`](https://github.com/Blobscan/blobscan/commit/f138c01d1d656396cc6a48ee79700cd21bc9703f) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for paradex rollup and applied db migrations

- Updated dependencies [[`f138c01`](https://github.com/Blobscan/blobscan/commit/f138c01d1d656396cc6a48ee79700cd21bc9703f)]:
  - @blobscan/db@0.3.3

## 0.5.2

### Patch Changes

- [#347](https://github.com/Blobscan/blobscan/pull/347) [`24846f7`](https://github.com/Blobscan/blobscan/commit/24846f7ce2875ceabd7751f2e9359131e5820933) Thanks [@julien-marchand](https://github.com/julien-marchand)! - Added support for Linea Rollup

- Updated dependencies [[`24846f7`](https://github.com/Blobscan/blobscan/commit/24846f7ce2875ceabd7751f2e9359131e5820933)]:
  - @blobscan/db@0.3.2

## 0.5.1

### Patch Changes

- Updated dependencies [[`f62f1a2`](https://github.com/Blobscan/blobscan/commit/f62f1a2757d4209e7459ce18c4b7ea132258dbe5), [`f62f1a2`](https://github.com/Blobscan/blobscan/commit/f62f1a2757d4209e7459ce18c4b7ea132258dbe5), [`f62f1a2`](https://github.com/Blobscan/blobscan/commit/f62f1a2757d4209e7459ce18c4b7ea132258dbe5), [`cafdf6f`](https://github.com/Blobscan/blobscan/commit/cafdf6f5421f50ae0b88ea2563933f14e3db9d76)]:
  - @blobscan/blob-storage-manager@0.0.7
  - @blobscan/logger@0.0.6
  - @blobscan/blob-propagator@0.0.7
  - @blobscan/db@0.3.1
  - @blobscan/open-telemetry@0.0.6

## 0.5.0

### Minor Changes

- [#325](https://github.com/Blobscan/blobscan/pull/325) [`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167) Thanks [@mirshko](https://github.com/mirshko)! - Added support for mode and zora rollups

### Patch Changes

- Updated dependencies [[`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167)]:
  - @blobscan/db@0.3.0
  - @blobscan/blob-propagator@0.0.6
  - @blobscan/blob-storage-manager@0.0.6

## 0.4.2

### Patch Changes

- Updated dependencies [[`04bfb3c`](https://github.com/Blobscan/blobscan/commit/04bfb3cc78ce76f5e08cca1063f33bd6714b7096)]:
  - @blobscan/logger@0.0.5
  - @blobscan/blob-propagator@0.0.5
  - @blobscan/blob-storage-manager@0.0.5
  - @blobscan/db@0.2.1
  - @blobscan/open-telemetry@0.0.5

## 0.4.1

### Patch Changes

- [#308](https://github.com/Blobscan/blobscan/pull/308) [`62ad85c`](https://github.com/Blobscan/blobscan/commit/62ad85c74214e807d9d58a310801dee96befd93c) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for zkSync rollup

## 0.4.0

### Minor Changes

- [#277](https://github.com/Blobscan/blobscan/pull/277) [`39fb917`](https://github.com/Blobscan/blobscan/commit/39fb917444f2751ddbd1f571fdcd6f66919c078d) Thanks [@0xGabi](https://github.com/0xGabi)! - Included filter per rollup for blobs and transactions

### Patch Changes

- Updated dependencies [[`3c09b5b`](https://github.com/Blobscan/blobscan/commit/3c09b5bf8ea854f30a6675b022a87b1a04960bf6), [`1ea0023`](https://github.com/Blobscan/blobscan/commit/1ea0023cdfdba270d0cadb307f8799baa75af414)]:
  - @blobscan/zod@0.0.4
  - @blobscan/db@0.2.0
  - @blobscan/blob-propagator@0.0.4
  - @blobscan/blob-storage-manager@0.0.4
  - @blobscan/open-telemetry@0.0.4

## 0.3.0

### Minor Changes

- [#284](https://github.com/Blobscan/blobscan/pull/284) [`14c0ed0`](https://github.com/Blobscan/blobscan/commit/14c0ed06ad543239138fc5c14f753a1cf2175032) Thanks [@0xGabi](https://github.com/0xGabi)! - Enhanced the `getByBlobId` procedure to include related transactions and blocks in the blob response

### Patch Changes

- [#291](https://github.com/Blobscan/blobscan/pull/291) [`1f40a4b`](https://github.com/Blobscan/blobscan/commit/1f40a4b7dbe73a947c3325588069bbbd50b334da) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the slot number from block IDs to eliminate ambiguities

- [#296](https://github.com/Blobscan/blobscan/pull/296) [`56ebc7d`](https://github.com/Blobscan/blobscan/commit/56ebc7d0fa44ef5abdea4df4ab31fe697bcfde21) Thanks [@0xGabi](https://github.com/0xGabi)! - Fixed blob gas as calldata calculation

- [#295](https://github.com/Blobscan/blobscan/pull/295) [`b307c59`](https://github.com/Blobscan/blobscan/commit/b307c59cace1858634b0bf54099338429c69ce63) Thanks [@0xGabi](https://github.com/0xGabi)! - Split getByBlockId schema to handle openapi parse restrictions

- [#294](https://github.com/Blobscan/blobscan/pull/294) [`3a9c304`](https://github.com/Blobscan/blobscan/commit/3a9c3045b35dd3efef29caa75b87cbf5549f7ee2) Thanks [@0xGabi](https://github.com/0xGabi)! - Resolved overall stats format

- Updated dependencies [[`9d018bd`](https://github.com/Blobscan/blobscan/commit/9d018bd56895ad6e904bda8ec81c850c02230b11)]:
  - @blobscan/db@0.1.2

## 0.2.1

### Patch Changes

- Updated dependencies [[`411023b`](https://github.com/Blobscan/blobscan/commit/411023b92abe25f21e06e4084faca43cde0f41c3), [`a39efaf`](https://github.com/Blobscan/blobscan/commit/a39efafec2732d0ceced9f97fc0d538cf7b0c922), [`0c937dc`](https://github.com/Blobscan/blobscan/commit/0c937dc29f1fec3e9390179f0ae37559ba5ce6c3), [`824ccc0`](https://github.com/Blobscan/blobscan/commit/824ccc01ef8c533dcf5ed8d9cd1b5f9ce30ed145)]:
  - @blobscan/db@0.1.1
  - @blobscan/zod@0.0.3
  - @blobscan/blob-propagator@0.0.3
  - @blobscan/blob-storage-manager@0.0.3
  - @blobscan/open-telemetry@0.0.3

## 0.2.0

### Minor Changes

- [#272](https://github.com/Blobscan/blobscan/pull/272) [`e4bced8`](https://github.com/Blobscan/blobscan/commit/e4bced8334239c71f59f04c0a487e2a71bca7369) Thanks [@PJColombo](https://github.com/PJColombo)! - Revamped the reorged slots handling endpoint.

  The endpoint now accepts a set of forked slots and marks those that exist in the database as reorganized. This is achieved by transferring the transactions of the corresponding blocks to the fork transactions table.

## 0.1.0

### Minor Changes

- [#259](https://github.com/Blobscan/blobscan/pull/259) [`02f5bb8`](https://github.com/Blobscan/blobscan/commit/02f5bb867ed991438950bce83fd0a41c56580679) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for new blob field (kzg proof)

- [#235](https://github.com/Blobscan/blobscan/pull/235) [`71887f8`](https://github.com/Blobscan/blobscan/commit/71887f8dc09b45b0cb0748c0d6e8ddce2662f34d) Thanks [@PJColombo](https://github.com/PJColombo)! - - Add Support For Block Reorganizations:

  - Prisma:
    - Create `TransactionFork` model.
    - Utilize the block's hash as a foreign key instead of the block number.
  - API:

    - Introduce an indexer's TRPC procedure/endpoint to manage reorganizations.
    - Enable retrieval of either normal or reorganized blocks in block getter procedures.

  - Update Blockchain Synced State by Monitoring Lower and Upper Synced Slots:

    - Prisma:
      - Add `last_lower_synced_slot` and `last_upper_synced_slot` fields to `BlockchainSyncState` model.
    - API:
      - Move the blockchain synced state updater procedure from the indexer's router to its dedicated router.
      - Overhaul blockchain synced state procedures for updating and retrieving the entire entity, rather than making granular updates.

  - Make the Last Finalized Block Optional.

- [#254](https://github.com/Blobscan/blobscan/pull/254) [`cc1b68c`](https://github.com/Blobscan/blobscan/commit/cc1b68c190a6ccd000b823e52253bebe3af8e243) Thanks [@0xGabi](https://github.com/0xGabi)! - Added the following API changes:

  - Allowed to retrieve blocks by id (hash, slot, number)
  - Allowed to retrieve blobs by id (hash, commitment)
  - Added new procedure to retrieve full entities for blocks and transactions
  - Added support for OpenAPI retrieval procedures for blobs, transactions, and blocks
  - Allowed to configure OpenAPI document baseUrl

- [#252](https://github.com/Blobscan/blobscan/pull/252) [`534545c`](https://github.com/Blobscan/blobscan/commit/534545c321e716d24f2d73d89660271610189a8a) Thanks [@PJColombo](https://github.com/PJColombo)! - Eliminated the need for the Beacon API endpoint in stats calculation by tracking the last finalized block in the database and utilizing it internally.

### Patch Changes

- [#247](https://github.com/Blobscan/blobscan/pull/247) [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73) Thanks [@0xGabi](https://github.com/0xGabi)! - Set up changeset

- Updated dependencies [[`71887f8`](https://github.com/Blobscan/blobscan/commit/71887f8dc09b45b0cb0748c0d6e8ddce2662f34d), [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73), [`acf8dff`](https://github.com/Blobscan/blobscan/commit/acf8dff07d62a33d5dfa3789fd1f4e2aa3e968a3), [`263d86f`](https://github.com/Blobscan/blobscan/commit/263d86ff5e35f7cf9d5bf18f6b745f8dd6249e62), [`cb732e7`](https://github.com/Blobscan/blobscan/commit/cb732e7febcbc05bdec2221fec1213bcb8172717), [`534545c`](https://github.com/Blobscan/blobscan/commit/534545c321e716d24f2d73d89660271610189a8a), [`5ed5186`](https://github.com/Blobscan/blobscan/commit/5ed51867d5b01b0572bfa69f3211a5b5bfaf254e)]:
  - @blobscan/db@0.1.0
  - @blobscan/blob-storage-manager@0.0.2
  - @blobscan/blob-propagator@0.0.2
  - @blobscan/open-telemetry@0.0.2
  - @blobscan/dayjs@0.0.2
  - @blobscan/zod@0.0.2
