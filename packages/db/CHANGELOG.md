# @blobscan/db

## 0.39.0

### Minor Changes

- [#1202](https://github.com/Blobscan/blobscan/pull/1202) [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the execution fees to the address metrics tables: `sent_total_execution_base_fee`, `sent_total_priority_fee` and their USD columns, and the same columns with the `received_` prefix. A row has NULL in these columns when one or more of its transactions have no execution fee data. After the migration, backfill the address metrics partitions in Dagster to fill the old rows.

## 0.38.1

### Patch Changes

- [#1218](https://github.com/Blobscan/blobscan/pull/1218) [`dfd2e50`](https://github.com/Blobscan/blobscan/commit/dfd2e50785148f96bc90fb391c282b1210cfc868) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - `backfill:transactions` skips the transactions of reorged blocks, which have no receipt: before, each run reported them as failed and ended with an error. It also reads the transactions in block order, with the block number index, instead of in the random order of their hashes

## 0.38.0

### Minor Changes

- [#1209](https://github.com/Blobscan/blobscan/pull/1209) [`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Build the blob data URLs of Swarm references from the new `SWARM_STORAGE_GATEWAY_URL` setting instead of a hardcoded public gateway. Unset, no URL is returned for them, so set it to `https://api.gateway.ethswarm.org` to keep the previous URLs

## 0.37.0

### Minor Changes

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed the ETH/USD prices of the transactions of a blob. The prices are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.

  Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.

- [#1170](https://github.com/Blobscan/blobscan/pull/1170) [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the blob space capacity, utilization and usage range columns to the metrics tables, and the `block_time_boundary` table.

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added the index `blobs_on_transactions_blob_order_idx` on `(blob_hash, block_timestamp, tx_index, index, tx_hash)` for the pages of the transactions of a blob, and removed `blobs_on_transactions_blob_hash_idx`. Both migrations use `CONCURRENTLY`, so they do not lock the table for writes.

- [#1181](https://github.com/Blobscan/blobscan/pull/1181) [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the execution fees of blob transactions to the metrics tables: `totalExecutionBaseFee`, `totalPriorityFee`, `totalExecutionBaseFeeUsd`, and `totalPriorityFeeUsd`. `GET /stats/timeseries` and `GET /stats/overall` return them.

  The execution fees of a metrics row are `null` when one or more of its transactions have no execution fee data (gas used, effective gas price, or base fee per gas of the block). The rollups and the all-time row follow the same rule. Before you use these metrics, run the transaction backfill (`pnpm --filter @blobscan/db backfill:transactions`), and then backfill all the `hourly_metrics` partitions in Dagster.

- [#1182](https://github.com/Blobscan/blobscan/pull/1182) [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the time of each maximum and minimum value to the metrics tables: `max_blob_gas_price_at`, `min_blob_gas_price_at`, `max_eth_price_at` and `min_eth_price_at`. A blob gas price gets the timestamp of its block, and an ETH price gets the timestamp of its price row. When many rows have the same value, the time is the earliest one. The Dagster aggregation fills these columns at each level, and `stats.getOverall` and `stats.getTimeseries` return them. The columns stay `NULL` for the old rows until you backfill `hourly_metrics` in Dagster.

- [#1185](https://github.com/Blobscan/blobscan/pull/1185) [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `totalChainBlocks` to the metrics and the stats endpoints: the number of blocks of the period, with or without blobs. Use it as the divisor of a per-block value, for example `totalBlobGasLimit / totalChainBlocks`. The in-progress hour now has blob space values. Backfill all the `hourly_metrics` partitions to fill the older rows.

- [#1197](https://github.com/Blobscan/blobscan/pull/1197) [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the address activity columns to the network metrics tables. Added the generated `is_sender` and `is_receiver` columns and the `received_first_non_self_block_timestamp` column to the address metrics tables.

## 0.36.0

### Minor Changes

- [#1143](https://github.com/Blobscan/blobscan/pull/1143) [`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added receipt-based transaction fees, execution status, raw input, and an RPC backfill command. Added fee breakdowns, historical USD values, block fee totals, and value-shaped loading skeletons. Updated indexer documentation.

## 0.35.1

### Patch Changes

- [#1123](https://github.com/Blobscan/blobscan/pull/1123) [`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup folders with shared metadata, icons, and poster addresses, plus a sync command that generates registry entries, icon imports, and Prisma enum entries. Updated explorer filters, database seed data, and contributor instructions to use the shared definitions.

## 0.35.0

### Minor Changes

- [#1083](https://github.com/Blobscan/blobscan/pull/1083) [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the metrics of each address. New tables keep the hourly (last 30 days), daily, weekly, monthly, yearly and all-time values of each address as sender and as receiver. New Dagster assets fill them, and a daily schedule deletes the hourly rows older than 30 days. As for the network metrics, the weekly and monthly values come from the daily rows, the yearly values come from the monthly rows, and the all-time values come from the closed years, months and days.

## 0.34.1

### Patch Changes

- [#1080](https://github.com/Blobscan/blobscan/pull/1080) [`01486ec`](https://github.com/Blobscan/blobscan/commit/01486ecf4fb57b72a48a18fad5c23668d74e76c6) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added the rotated mainnet batchers of hashkey, paradex, taiko, unichain and zircuit

## 0.34.0

### Minor Changes

- [#1070](https://github.com/Blobscan/blobscan/pull/1070) [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de) Thanks [@PJColombo](https://github.com/PJColombo)! - Exported the zod model schemas and `transactionAllComputedFieldsSchema` from the `@blobscan/db` index. Changed the imports from `@blobscan/db/prisma/zod`, `@blobscan/db/prisma/extensions` and `@blobscan/rollups/src/RollupRegistry` to the package indexes.

- [#1074](https://github.com/Blobscan/blobscan/pull/1074) [`a943787`](https://github.com/Blobscan/blobscan/commit/a943787137d3eb62dc0ab248eb024e9f667be59b) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the block range to the hourly, daily, weekly, monthly, yearly and all-time metrics tables: `first_block_number`, `last_block_number`, `first_slot`, `last_slot`, `first_epoch`, `last_epoch`, `first_block_timestamp` and `last_block_timestamp`. Dagster sets them each time it aggregates a period.

  Each row gets the range of its own transactions. As a result, a category or a rollup row can have a smaller range than the global row. The epoch comes from the block, and it is NULL when the block has no epoch.

  The existing rows have NULL values until Dagster aggregates their periods again.

- [#1061](https://github.com/Blobscan/blobscan/pull/1061) [`b791ab2`](https://github.com/Blobscan/blobscan/commit/b791ab2d07cec44602d50407756e41bd9fa3af65) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for adi, aztec, robinhood, syndicate and xlayer, and added new blob submitters for abstract, ink, lighter, pegglecoin and taiko

### Patch Changes

- [#1077](https://github.com/Blobscan/blobscan/pull/1077) [`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed the search and the address filters, which did not find addresses with upper-case letters (for example, checksummed addresses). The API now changes addresses to lower case before it reads the database.

## 0.33.1

### Patch Changes

- Updated dependencies [[`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0)]:
  - @blobscan/zod@0.2.0
  - @blobscan/logger@0.1.6
  - @blobscan/open-telemetry@0.0.12

## 0.33.0

### Minor Changes

- [#1053](https://github.com/Blobscan/blobscan/pull/1053) [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `updated_at` column to the hourly, daily, weekly, monthly and yearly metrics tables. Dagster sets it each time it aggregates a period. The timeseries stats endpoint gives `currentPeriod.updatedAt`, the time of the last update of the current period. The series do not include it as a metric.

  The chart tooltip of the current period shows a red pulse and "Live" next to the date, and the time of the last update below it (for example, "Updated 5 minutes ago"). The metrics docs describe the current period.

  The existing rows get the time of the migration as their update time.

## 0.32.0

### Minor Changes

- [#1050](https://github.com/Blobscan/blobscan/pull/1050) [`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxBlobGasPrice` and `minBlobGasPrice` metrics. Dagster calculates them from the blob gas price of the blocks in each period, and the stats endpoints return them in the global dimension. The Avg. Blob Gas Price chart is now the Blob Gas Price chart: it shows the maximum, the average and the minimum, with a band between the maximum and the minimum. Its full-view page moves from `/stat/avg-blob-gas-price` to `/stat/blob-gas-price`, and the old URL redirects to the new one.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill.

- [#1048](https://github.com/Blobscan/blobscan/pull/1048) [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added the `maxEthPrice`, `minEthPrice` and `avgEthPrice` metrics. Dagster calculates them from the ETH/USD prices for each period, and the stats endpoints return them in the global dimension. The stats page shows them in a new ETH Price chart.

  After the deploy, run a backfill of the `hourly_metrics` partitions to calculate these metrics for the old periods. The daily, weekly, monthly and yearly metrics update automatically after the hourly backfill. Do the same after you load ETH prices that are more than 3 hours old (for example, after an ETH price syncer outage): the hourly catch-up schedule only calculates the last 3 hours again.

- [#1049](https://github.com/Blobscan/blobscan/pull/1049) [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the USD fee metrics `totalBlobBaseFeeUsd`, `totalBlobAsCalldataFeeUsd` and `totalBlobMaxFeeUsd` to the metrics tables and to the stats endpoints. Also add `totalUsdPricedTransactions`, the count of the transactions that have a USD fee. Dagster converts the fee of each transaction at the ETH/USD price of the minute of its block, as the API does for a transaction, and then adds the results. A transaction with no price for its minute is not included, and a metric is `null` when no transaction in its group has a price.

  The calldata fee metrics (`totalBlobAsCalldataFee`, `avgBlobAsCalldataFee` and `totalBlobAsCalldataFeeUsd`) now use the gas price of the transaction, not the blob gas price, as the API does for a transaction. The old values are too low.

  The stats page shows the Total Blob Fees and Total Tx Fees Saved cards in USD. The Total Blob Base Fees and Avg. Blob Base Fee charts start in USD, and each chart has a toggle next to its Full View link that switches it to ETH. Their detail pages have the same toggle, and the URL keeps the unit (`?unit=usd`). The USD average is the total USD fee divided by `totalUsdPricedTransactions`, so a transaction with no price does not make the average too low. Formatted ETH amounts now show the unit as "Ether", not "ether".

  The new columns are empty after the migration. The price syncer must write one price each minute (`ETH_PRICE_SYNCER_CRON_PATTERN="* * * * *"`). Backfill `eth_usd_price` back to Dencun first, and then backfill the metrics partitions.

## 0.31.1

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

- [#1035](https://github.com/Blobscan/blobscan/pull/1035) [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Migrated the API to tRPC 11 and replaced `trpc-openapi` with `trpc-to-openapi`. Updated the web client to tRPC 11 and React Query 5, removed the temporary `trpc-openapi` patch, and aligned binary/seed data with the TypeScript 5.9 buffer types.

- [#1034](https://github.com/Blobscan/blobscan/pull/1034) [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update dependencies to remediate security advisories.

  - Upgrade Sentry, OpenTelemetry, Vitest, Next.js, bee-js and storage clients
  - Upgrade `@vercel/ncc` so the REST API bundle supports the new OpenTelemetry packages
  - Adapt the docs Markdoc loader to Next.js 16.3's SWC bundle layers
  - Remove the unused `@upstash/feedback` dependency

- Updated dependencies [[`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a)]:
  - @blobscan/open-telemetry@0.0.11
  - @blobscan/zod@0.1.1

## 0.31.0

### Minor Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

## 0.30.0

### Minor Changes

- [#1017](https://github.com/Blobscan/blobscan/pull/1017) [`332f0b9`](https://github.com/Blobscan/blobscan/commit/332f0b9edd8d4195223e24317101b01d479b7f85) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Made the metrics `avg_*` columns Postgres stored generated columns (total / count of the same row) and removed the average calculations from the Dagster aggregation SQL

### Patch Changes

- [#1027](https://github.com/Blobscan/blobscan/pull/1027) [`501fc9b`](https://github.com/Blobscan/blobscan/commit/501fc9b820a3390d086cbbfea272faeae007c1e5) Thanks [@PJColombo](https://github.com/PJColombo)! - Fix IPFS blobs that the gateway serves as images.

  - Add `?filename=<cid>.bin` to the IPFS blob URL. The gateway then serves the blob as `application/octet-stream`. Before, the gateway used the first bytes of the blob to find its type, and blobs that start with `00 00 01 00` or `00 00 02 00` were served as `image/x-icon`.
  - The `/api/blob-data` proxy now reads IPFS data as binary for all Content-Types. Before, it returned an error when the gateway sent a type other than `application/octet-stream`.

- [#1025](https://github.com/Blobscan/blobscan/pull/1025) [`d5db628`](https://github.com/Blobscan/blobscan/commit/d5db6280a013b4c6b12b7db5f743215487fcadba) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed re-indexing a blob overwriting its KZG proof with the point at infinity. Since Fulu, beacon nodes return that value in place of the proof of a blob they rebuilt from PeerDAS data; the upsert now keeps the stored proof when the incoming one is that placeholder.

## 0.29.1

### Patch Changes

- [#1005](https://github.com/Blobscan/blobscan/pull/1005) [`68d6570`](https://github.com/Blobscan/blobscan/commit/68d6570999479564e9a8acded06b431812eb1ae3) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Drop the unused `inserted_at` indexes

  No application query filters or orders by `inserted_at` on `address`,
  `blob`, `block`, or `transaction`, and production index statistics show
  zero scans over the database's entire lifetime while the four indexes
  occupied ~635 MB combined and added maintenance work to every insert.

- [#1003](https://github.com/Blobscan/blobscan/pull/1003) [`f9accce`](https://github.com/Blobscan/blobscan/commit/f9acccec34b8c34e2cea93989f626eab96b0ca1a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Drop three redundant database indexes

  `transaction(from_id, block_timestamp)` is a strict prefix of
  `transaction(from_id, block_timestamp, index)`,
  `blobs_on_transactions(tx_hash)` is a prefix of both the primary key
  `(tx_hash, index)` and `(tx_hash, blob_hash)`, and
  `address(address, rollup)` leads with the primary-key column. Every query
  they served is served identically by the longer index or primary key, so
  they only added write and storage overhead on the largest tables.

## 0.29.0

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

## 0.28.0

### Minor Changes

- [#996](https://github.com/Blobscan/blobscan/pull/996) [`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901) Thanks [@PJColombo](https://github.com/PJColombo)! - Add an `epoch` field to blocks

  Track the consensus-layer epoch for each block. The indexer derives the
  epoch from the block slot (`floor(slot / slotsPerEpoch)`, via the new
  `Chain.getEpochBySlot` helper) and stores it on the block row, the block
  API responses now return it, and the block details page displays it. The
  column is nullable for now so existing rows can be backfilled in a
  follow-up before it's made non-nullable; until then the web falls back to
  deriving the epoch from the slot.

## 0.27.0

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

- [#992](https://github.com/Blobscan/blobscan/pull/992) [`4541f90`](https://github.com/Blobscan/blobscan/commit/4541f904031ffbcdde29c6cded0aa173efc65251) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix IPFS storage badge URL in blob explorer

  The `blobDataStorageReference` computed `url` field was missing a case
  for IPFS, so the IPFS badge in the blob list had no link. Add the
  `IPFS` case returning `${gatewayUrl}/ipfs/${dataCid}` and wire
  `IPFS_STORAGE_GATEWAY_URL` through the prisma clients in the web app
  and REST API server.

## 0.26.1

### Patch Changes

- [#958](https://github.com/Blobscan/blobscan/pull/958) [`ecd8888`](https://github.com/Blobscan/blobscan/commit/ecd88880c5c9055a35316a77b4a05b36e50f548c) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue on block fetcher procedure where hex values were being wrongly considered block numbers

## 0.26.0

### Minor Changes

- [#933](https://github.com/Blobscan/blobscan/pull/933) [`fea097f`](https://github.com/Blobscan/blobscan/commit/fea097f1ba88dae6639a93f975a19dea7ce16107) Thanks [@PJColombo](https://github.com/PJColombo)! - Made blob data storage reference computed field `url` optional

## 0.25.1

### Patch Changes

- [#929](https://github.com/Blobscan/blobscan/pull/929) [`39540a7`](https://github.com/Blobscan/blobscan/commit/39540a73b77909f113b4086c513c93655f91b074) Thanks [@PJColombo](https://github.com/PJColombo)! - Corrected the calculation of the block’s blob gas base fee in USD

## 0.25.0

### Minor Changes

- [#924](https://github.com/Blobscan/blobscan/pull/924) [`1e87f0e`](https://github.com/Blobscan/blobscan/commit/1e87f0ec6a9c94adb4fbecea7e6780f1ea1ff4ad) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob usage metrics (total blob usage size and avg blob usage size)

- [#923](https://github.com/Blobscan/blobscan/pull/923) [`52ed449`](https://github.com/Blobscan/blobscan/commit/52ed449be8721dcf9352a9222cf087be2e6ba6bc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for codex, flynet, gravity, hpp, katana, lachain, lighter, plume, powerloom, settlus, spire, symbiosis and pegglecoin

## 0.24.0

### Minor Changes

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated all network blob params calls

### Patch Changes

- [#915](https://github.com/Blobscan/blobscan/pull/915) [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `network-blob-config` package to `chains

## 0.23.0

### Minor Changes

- [#905](https://github.com/Blobscan/blobscan/pull/905) [`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added swarmy support

- [`96fd3b9`](https://github.com/Blobscan/blobscan/commit/96fd3b9ba660f48b3329ba019abd244fe9d82c9c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - add indexes to optimize rollup blob count queries

### Patch Changes

- Updated dependencies [[`5f30a43`](https://github.com/Blobscan/blobscan/commit/5f30a435c2ded5d3c36b3c39b88ca8a582f19def)]:
  - @blobscan/logger@0.1.4

## 0.22.1

### Patch Changes

- [#899](https://github.com/Blobscan/blobscan/pull/899) [`4a98059`](https://github.com/Blobscan/blobscan/commit/4a98059612e27be8faa63c3110d530d8b5fbca3a) Thanks [@PJColombo](https://github.com/PJColombo)! - Optimized eth usd price queries with a `LEFT JOIN` to short-circuit lookups

## 0.22.0

### Minor Changes

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Created an extension for computing extra fields for different models

### Patch Changes

- [#888](https://github.com/Blobscan/blobscan/pull/888) [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b) Thanks [@PJColombo](https://github.com/PJColombo)! - Separated upsert many and eth usd fetching functions into new extensions

## 0.21.0

### Minor Changes

- [#878](https://github.com/Blobscan/blobscan/pull/878) [`3fe35fe`](https://github.com/Blobscan/blobscan/commit/3fe35fe61eb3d2bae5f37e79b9a3921c7e59ba5a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for retrieving latest and oldest block

## 0.20.0

### Minor Changes

- [#861](https://github.com/Blobscan/blobscan/pull/861) [`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob usage size

## 0.19.0

### Minor Changes

- [#854](https://github.com/Blobscan/blobscan/pull/854) [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added a new method to block and tx model to retrieve the eth usd price for a given block id or tx hash

## 0.18.1

### Patch Changes

- Updated dependencies []:
  - @blobscan/logger@0.1.3
  - @blobscan/open-telemetry@0.0.10

## 0.18.0

### Minor Changes

- [#794](https://github.com/Blobscan/blobscan/pull/794) [`052da7e`](https://github.com/Blobscan/blobscan/commit/052da7e93a3c3289ec67097b8f8bc34315d84b2e) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `EthUsdPriceFeedState` model

## 0.17.0

### Minor Changes

- [#743](https://github.com/Blobscan/blobscan/pull/743) [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for zod-prisma to generate a zod schema for every Prisma model

## 0.16.0

### Minor Changes

- [#731](https://github.com/Blobscan/blobscan/pull/731) [`29b205a`](https://github.com/Blobscan/blobscan/commit/29b205a0e096a7cf42f26554c2f4818c94303295) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added ETH price feed state and eth usd price models

## 0.15.0

### Minor Changes

- [#730](https://github.com/Blobscan/blobscan/pull/730) [`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d) Thanks [@PJColombo](https://github.com/PJColombo)! - Added following rollups: abstract, aevo, ancient8, arenaz, bob, debankchain, ethernity, fraxtal, fuel, hashkey, hemi, hypr, infinaeon, ink, karak, kinto, lambda, lisk, manta, mantle, metamail, metis, mint, morph, nal, nanonnetwork, opbnb, optopia, orderly, pandasea, parallel, phala, polynomial, r0ar, race, rari, shape, snaxchain, soneium, superlumio, superseed, swanchain, swellchain, unichain, world, xga, zeronetwork and zircuit

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the `category` field from the `Transaction` model and now derive its value from the `rollup` field

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `category` from `Transaction` model and computed it from `rollup` field

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Reallocated the `rollup` field from the `Transaction` model to the `Address` model

- [#739](https://github.com/Blobscan/blobscan/pull/739) [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `AddressCategoryInfo` and added its columns to `Address` model

## 0.14.0

### Minor Changes

- [#721](https://github.com/Blobscan/blobscan/pull/721) [`242af90`](https://github.com/Blobscan/blobscan/commit/242af90b145ec95277172dc1a74ebb222231e58a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added last upper synced block root and block slot fields

## 0.13.0

### Minor Changes

- [#681](https://github.com/Blobscan/blobscan/pull/681) [`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Weavevm blob storage support

### Patch Changes

- [#666](https://github.com/Blobscan/blobscan/pull/666) [`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202) Thanks [@PJColombo](https://github.com/PJColombo)! - Corrected an issue in upsertMany operations where the firstBlockNumber column was not updated if it contained a null value

- [#666](https://github.com/Blobscan/blobscan/pull/666) [`e4dbe7a`](https://github.com/Blobscan/blobscan/commit/e4dbe7aa80b8bb885942cebb122c00e503db8202) Thanks [@PJColombo](https://github.com/PJColombo)! - Enhanced the calculation of unique blob daily aggregations to account for the uniqueness of blobs relative to previously existing blobs, rather than only within the current aggregation scope.

- Updated dependencies []:
  - @blobscan/logger@0.1.2
  - @blobscan/open-telemetry@0.0.9

## 0.12.0

### Minor Changes

- [#633](https://github.com/Blobscan/blobscan/pull/633) [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped blob, block and transaction overall and daily stats models

- [#633](https://github.com/Blobscan/blobscan/pull/633) [`c88e11f`](https://github.com/Blobscan/blobscan/commit/c88e11f223df7543ae28c0d7e998c8e20c5690ea) Thanks [@PJColombo](https://github.com/PJColombo)! - Added overall and daily stats models

### Patch Changes

- [#643](https://github.com/Blobscan/blobscan/pull/643) [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added address category info constraints to transaction model

- [#643](https://github.com/Blobscan/blobscan/pull/643) [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5) Thanks [@PJColombo](https://github.com/PJColombo)! - Created indexes for block number fields

## 0.11.0

### Minor Changes

- [#529](https://github.com/Blobscan/blobscan/pull/529) [`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added `decodedFields` JSON field for storing decoded-blob-related data

## 0.10.0

### Minor Changes

- [#551](https://github.com/Blobscan/blobscan/pull/551) [`7240bba`](https://github.com/Blobscan/blobscan/commit/7240bba44dfa65d208cd027d723d9fb7a2f988f7) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `category` column to `Transaction` model

- [#576](https://github.com/Blobscan/blobscan/pull/576) [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026) Thanks [@PJColombo](https://github.com/PJColombo)! - Added aggregation columns to track transaction total and average blob max fees

- [#576](https://github.com/Blobscan/blobscan/pull/576) [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for category and rollup aggregations

- [#496](https://github.com/Blobscan/blobscan/pull/496) [`16870e4`](https://github.com/Blobscan/blobscan/commit/16870e45df3d633e1dfae125704d7a33868c733f) Thanks [@xFJA](https://github.com/xFJA)! - Exposed Prisma enums from a separated file

- [#584](https://github.com/Blobscan/blobscan/pull/584) [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee) Thanks [@PJColombo](https://github.com/PJColombo)! - Added tx index to `BlobsOnTransactions` model

- [#559](https://github.com/Blobscan/blobscan/pull/559) [`3507a88`](https://github.com/Blobscan/blobscan/commit/3507a88edc5a9648664fba59f78481ecdc4ca77b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added blob gas used to `Transaction` model

### Patch Changes

- Updated dependencies [[`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026)]:
  - @blobscan/dayjs@0.1.0

## 0.9.0

### Minor Changes

- [#445](https://github.com/Blobscan/blobscan/pull/445) [`de3ceb5`](https://github.com/Blobscan/blobscan/commit/de3ceb5c9f2130ba407c64effe744f214fd6cad7) Thanks [@PJColombo](https://github.com/PJColombo)! - Made `proof` field on `Blob` model mandatory

### Patch Changes

- [#445](https://github.com/Blobscan/blobscan/pull/445) [`de3ceb5`](https://github.com/Blobscan/blobscan/commit/de3ceb5c9f2130ba407c64effe744f214fd6cad7) Thanks [@PJColombo](https://github.com/PJColombo)! - Created index for `proof` field on `Blob` model

## 0.8.0

### Minor Changes

- [#422](https://github.com/Blobscan/blobscan/pull/422) [`a00fdbb`](https://github.com/Blobscan/blobscan/commit/a00fdbb08a5d17a07e7a4f759572fd598ccf7ce7) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced block number and timestamp columns to the transaction table, enabling faster and more efficient sorting and filtering when retrieving multiple transactions.

- [#415](https://github.com/Blobscan/blobscan/pull/415) [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Dropped average blob size stat

- [#411](https://github.com/Blobscan/blobscan/pull/411) [`363a5aa`](https://github.com/Blobscan/blobscan/commit/363a5aae45e087b8938325a472e2c1c1dcfde42d) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added an updated at field to blob storages state model

- [#423](https://github.com/Blobscan/blobscan/pull/423) [`e2bc7cc`](https://github.com/Blobscan/blobscan/commit/e2bc7ccb0cedf74fd1811f6ba76f672d67218e84) Thanks [@PJColombo](https://github.com/PJColombo)! - Introduced block number and timestamp fields to the `BlobsOnTransactions` model, enabling faster and more efficient sorting and filtering when retrieving multiple blobs.

- [#424](https://github.com/Blobscan/blobscan/pull/424) [`097f5d5`](https://github.com/Blobscan/blobscan/commit/097f5d5be60a2bfb82faf8731e1901144abf125a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added transaction index

### Patch Changes

- [#419](https://github.com/Blobscan/blobscan/pull/419) [`3e15dd1`](https://github.com/Blobscan/blobscan/commit/3e15dd1bc074cde951aedf307fdbdb668bcc081b) Thanks [@PJColombo](https://github.com/PJColombo)! - Added block number index

- [#420](https://github.com/Blobscan/blobscan/pull/420) [`cd96277`](https://github.com/Blobscan/blobscan/commit/cd96277acf3a2e25f6ca1332fc66283cfd95f673) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where get latest block extension function was taking into account reorged blocks as well

- [#415](https://github.com/Blobscan/blobscan/pull/415) [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed an issue where the daily average max blob gas fee wasn't getting updated when running the stats aggregations

- Updated dependencies [[`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735)]:
  - @blobscan/open-telemetry@0.0.8
  - @blobscan/logger@0.1.1

## 0.7.0

### Minor Changes

- [#409](https://github.com/Blobscan/blobscan/pull/409) [`4ff5c4d`](https://github.com/Blobscan/blobscan/commit/4ff5c4d720463fd607a32fe35466a3e0dad045f9) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for Taiko, Blast, and Optopia rollups

## 0.6.0

### Minor Changes

- [#398](https://github.com/Blobscan/blobscan/pull/398) [`9d2e6ac`](https://github.com/Blobscan/blobscan/commit/9d2e6aca545a3dde9be5742afbe71b12d675420c) Thanks [@0xGabi](https://github.com/0xGabi)! - Added sepolia new rollups

## 0.5.0

### Minor Changes

- [#380](https://github.com/Blobscan/blobscan/pull/380) [`89df217`](https://github.com/Blobscan/blobscan/commit/89df217e817727a710a7c3217ad7be4750de93ce) Thanks [@PJColombo](https://github.com/PJColombo)! - Dropped `filterNewBlobs` method from base extension

### Patch Changes

- [#387](https://github.com/Blobscan/blobscan/pull/387) [`b4e8d2c`](https://github.com/Blobscan/blobscan/commit/b4e8d2cd63d4f2b307f21848c23da14acc265ab0) Thanks [@0xGabi](https://github.com/0xGabi)! - Added boba, camp, kroma, metal and pgn rollups

- Updated dependencies [[`0a61aec`](https://github.com/Blobscan/blobscan/commit/0a61aec545fa1b3b7a44b2a7c9e9a8e8250c1362), [`72e4b96`](https://github.com/Blobscan/blobscan/commit/72e4b963e2e735156032467554e6cc3cd311097e), [`7bb6f49`](https://github.com/Blobscan/blobscan/commit/7bb6f4912c89d0dd436e325677c801200e32edba), [`5ffb8ca`](https://github.com/Blobscan/blobscan/commit/5ffb8ca355bfcd02393a3b40e89b9d7a1a5a05e8)]:
  - @blobscan/logger@0.1.0
  - @blobscan/open-telemetry@0.0.7

## 0.4.0

### Minor Changes

- [#358](https://github.com/Blobscan/blobscan/pull/358) [`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8) Thanks [@PJColombo](https://github.com/PJColombo)! - Added file system blob storage

## 0.3.3

### Patch Changes

- [#349](https://github.com/Blobscan/blobscan/pull/349) [`f138c01`](https://github.com/Blobscan/blobscan/commit/f138c01d1d656396cc6a48ee79700cd21bc9703f) Thanks [@0xGabi](https://github.com/0xGabi)! - Added support for paradex rollup and applied db migrations

## 0.3.2

### Patch Changes

- [#347](https://github.com/Blobscan/blobscan/pull/347) [`24846f7`](https://github.com/Blobscan/blobscan/commit/24846f7ce2875ceabd7751f2e9359131e5820933) Thanks [@julien-marchand](https://github.com/julien-marchand)! - Added support for Linea Rollup

## 0.3.1

### Patch Changes

- Updated dependencies [[`cafdf6f`](https://github.com/Blobscan/blobscan/commit/cafdf6f5421f50ae0b88ea2563933f14e3db9d76)]:
  - @blobscan/logger@0.0.6
  - @blobscan/open-telemetry@0.0.6

## 0.3.0

### Minor Changes

- [#325](https://github.com/Blobscan/blobscan/pull/325) [`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167) Thanks [@mirshko](https://github.com/mirshko)! - Added support for mode and zora rollups

## 0.2.1

### Patch Changes

- Updated dependencies [[`04bfb3c`](https://github.com/Blobscan/blobscan/commit/04bfb3cc78ce76f5e08cca1063f33bd6714b7096)]:
  - @blobscan/logger@0.0.5
  - @blobscan/open-telemetry@0.0.5

## 0.2.0

### Minor Changes

- [#277](https://github.com/Blobscan/blobscan/pull/277) [`1ea0023`](https://github.com/Blobscan/blobscan/commit/1ea0023cdfdba270d0cadb307f8799baa75af414) Thanks [@0xGabi](https://github.com/0xGabi)! - Added Rollup enum and new source rollup field on tx model

### Patch Changes

- Updated dependencies []:
  - @blobscan/logger@0.0.4
  - @blobscan/open-telemetry@0.0.4

## 0.1.2

### Patch Changes

- [#287](https://github.com/Blobscan/blobscan/pull/287) [`9d018bd`](https://github.com/Blobscan/blobscan/commit/9d018bd56895ad6e904bda8ec81c850c02230b11) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where reorged blocks where being included in the daily stats aggregations

## 0.1.1

### Patch Changes

- [#275](https://github.com/Blobscan/blobscan/pull/275) [`411023b`](https://github.com/Blobscan/blobscan/commit/411023b92abe25f21e06e4084faca43cde0f41c3) Thanks [@PJColombo](https://github.com/PJColombo)! - Abstracted date normalization into its own function

- [#278](https://github.com/Blobscan/blobscan/pull/278) [`0c937dc`](https://github.com/Blobscan/blobscan/commit/0c937dc29f1fec3e9390179f0ae37559ba5ce6c3) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed a bug where reorganized blocks were mistakenly included in the aggregation process for stats calculation.

- [#278](https://github.com/Blobscan/blobscan/pull/278) [`824ccc0`](https://github.com/Blobscan/blobscan/commit/824ccc01ef8c533dcf5ed8d9cd1b5f9ce30ed145) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where incrementally updating average-related statistics with a new value of zero—due to the absence of data in the new block range—incorrectly reduced the current average, instead of properly handling cases with no blocks.

- Updated dependencies []:
  - @blobscan/logger@0.0.3
  - @blobscan/open-telemetry@0.0.3

## 0.1.0

### Minor Changes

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

- [#252](https://github.com/Blobscan/blobscan/pull/252) [`534545c`](https://github.com/Blobscan/blobscan/commit/534545c321e716d24f2d73d89660271610189a8a) Thanks [@PJColombo](https://github.com/PJColombo)! - Eliminated the need for the Beacon API endpoint in stats calculation by tracking the last finalized block in the database and utilizing it internally.

- [#259](https://github.com/Blobscan/blobscan/pull/259) [`5ed5186`](https://github.com/Blobscan/blobscan/commit/5ed51867d5b01b0572bfa69f3211a5b5bfaf254e) Thanks [@0xGabi](https://github.com/0xGabi)! - Added kzg proof field to Blob table

### Patch Changes

- [#247](https://github.com/Blobscan/blobscan/pull/247) [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73) Thanks [@0xGabi](https://github.com/0xGabi)! - Set up changeset

- [#271](https://github.com/Blobscan/blobscan/pull/271) [`acf8dff`](https://github.com/Blobscan/blobscan/commit/acf8dff07d62a33d5dfa3789fd1f4e2aa3e968a3) Thanks [@0xGabi](https://github.com/0xGabi)! - Updated blob kzg proof field to non-unique

- [#252](https://github.com/Blobscan/blobscan/pull/252) [`263d86f`](https://github.com/Blobscan/blobscan/commit/263d86ff5e35f7cf9d5bf18f6b745f8dd6249e62) Thanks [@PJColombo](https://github.com/PJColombo)! - Improved date normalization error message

- [#252](https://github.com/Blobscan/blobscan/pull/252) [`cb732e7`](https://github.com/Blobscan/blobscan/commit/cb732e7febcbc05bdec2221fec1213bcb8172717) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved Date normalization issue

- Updated dependencies [[`2bce443`](https://github.com/Blobscan/blobscan/commit/2bce443401b1875df40298ebd957f86a92539397), [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73)]:
  - @blobscan/logger@0.0.2
  - @blobscan/open-telemetry@0.0.2
  - @blobscan/dayjs@0.0.2
