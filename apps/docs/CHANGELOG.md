# @blobscan/docs

## 0.3.9

### Patch Changes

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Moved the cursor-paginated routes to `/v2` and added routes that return the transactions of a blob page by page.

  - Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
  - Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob and the first page of its positions in transactions (`transactions` and `pagination`). It takes `ps` (default 50), `sort`, `type` and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
  - Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): each page of the positions of a blob, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The `nextCursor` of `GET /v2/blobs/{id}` continues here, and the rows do not repeat the blob. With `count=true`, `totalTransactions` has the total. Only this route counts, because the total depends on the list parameters and is not a field of the blob.
  - The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
  - `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format (with the first page for the given `expand` and `ps`), and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.

- [#1172](https://github.com/Blobscan/blobscan/pull/1172) [`84b4750`](https://github.com/Blobscan/blobscan/commit/84b475035fd569bbacadd7dd5715811a97ab8062) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated Next.js from 16.4.3 to 16.5.0. This version fixes the security advisories that affect Next.js 16.4.4 and earlier (GHSA-f3mh-rxg3-f5g2, GHSA-7qx7-33qx-rqx2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf, GHSA-vc7v-qv4w-wrv8, GHSA-mfr8-8qww-v76h).

## 0.3.8

### Patch Changes

- [#1143](https://github.com/Blobscan/blobscan/pull/1143) [`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc) Thanks [@PJColombo](https://github.com/PJColombo)! - Added receipt-based transaction fees, execution status, raw input, and an RPC backfill command. Added fee breakdowns, historical USD values, block fee totals, and value-shaped loading skeletons. Updated indexer documentation.

## 0.3.7

### Patch Changes

- [#1123](https://github.com/Blobscan/blobscan/pull/1123) [`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f) Thanks [@PJColombo](https://github.com/PJColombo)! - Added rollup folders with shared metadata, icons, and poster addresses, plus a sync command that generates registry entries, icon imports, and Prisma enum entries. Updated explorer filters, database seed data, and contributor instructions to use the shared definitions.

- [#1120](https://github.com/Blobscan/blobscan/pull/1120) [`d0d6d60`](https://github.com/Blobscan/blobscan/commit/d0d6d60ebe29184046b9f4827c9a7e21165df567) Thanks [@PJColombo](https://github.com/PJColombo)! - Removed the extra page-existence query from cursor pagination for blobs, blocks, and transactions. Inferred the opposite page from the cursor direction and kept empty-page recovery cursors, so navigation requires one page lookup instead of two.

## 0.3.6

### Patch Changes

- [#1114](https://github.com/Blobscan/blobscan/pull/1114) [`b7c66e4`](https://github.com/Blobscan/blobscan/commit/b7c66e4170021e7efe85a70f8ec10f3deade5a29) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add asset checks to the network metrics. They compare the hourly counts with the source tables, each rollup level with the level it is aggregated from, and the category and rollup rows of each hour with their totals, over the recent periods only (the last 48 hours, or the last closed days, weeks, months and years). A freshness check fails when the newest aggregated block is older than `DAGSTER_METRICS_MAX_LAG_MINUTES` (default 60). The checks run from a cron automation condition, and the scheduled jobs no longer run checks with their assets. A new `metrics_check_alert` sensor (stopped by default) alerts once when a check fails and once when it passes again, and waits for running backfills to end before it reports consistency failures.

- [#1105](https://github.com/Blobscan/blobscan/pull/1105) [`89b569a`](https://github.com/Blobscan/blobscan/commit/89b569a1fc6e5831e8b085f90be7d77e8ff7c658) Thanks [@PJColombo](https://github.com/PJColombo)! - Added cursor pagination at `/v1/blocks`, `/v1/blobs`, and `/v1/transactions`. Kept the existing unversioned list routes and tRPC `getAll` procedures compatible. Updated the web lists, including address page transactions, to use the new `getAllByCursor` procedures. Added First, Previous, and Next controls with cursor state in the URL, current and total page numbers, and item count badges that stay visible during page navigation. Replaced counts in parentheses with the shared count badge in detail page headings, search result headings, and Starknet table headings. Reduced count badge sizes relative to their headers and matched the loading skeleton to each badge size. Restricted web page sizes to 10, 25, 50, and 100, with 50 as the default for invalid route values.

  The new v1 routes use the returned `pagination.nextCursor` or `pagination.previousCursor` token through `cursor`. Their page size must be an integer from 1 to 100. The existing routes still accept `p` and keep their previous page-size rules.

  Reject numeric cursor positions above the database integer limit with a client error.

## 0.3.5

### Patch Changes

- [#1088](https://github.com/Blobscan/blobscan/pull/1088) [`4596075`](https://github.com/Blobscan/blobscan/commit/4596075d1486ba0bedda6821440c24fb6f03e21e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added a command that launches the metrics backfill after a rollup change

## 0.3.4

### Patch Changes

- [#1080](https://github.com/Blobscan/blobscan/pull/1080) [`01486ec`](https://github.com/Blobscan/blobscan/commit/01486ecf4fb57b72a48a18fad5c23668d74e76c6) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added the rotated mainnet batchers of hashkey, paradex, taiko, unichain and zircuit

## 0.3.3

### Patch Changes

- [#1053](https://github.com/Blobscan/blobscan/pull/1053) [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f) Thanks [@PJColombo](https://github.com/PJColombo)! - Add the `updated_at` column to the hourly, daily, weekly, monthly and yearly metrics tables. Dagster sets it each time it aggregates a period. The timeseries stats endpoint gives `currentPeriod.updatedAt`, the time of the last update of the current period. The series do not include it as a metric.

  The chart tooltip of the current period shows a red pulse and "Live" next to the date, and the time of the last update below it (for example, "Updated 5 minutes ago"). The metrics docs describe the current period.

  The existing rows get the time of the migration as their update time.

## 0.3.2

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

- [#1037](https://github.com/Blobscan/blobscan/pull/1037) [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376) Thanks [@PJColombo](https://github.com/PJColombo)! - Remove the Swarm stamp job.

  - `SwarmStorage` reads the batch ID from `SWARM_BATCH_ID`. It does not read it from the database.
  - `SWARM_BATCH_ID` is required when `SWARM_STORAGE_ENABLED=true`.
  - Remove the `SWARM_STAMP_CRON_PATTERN` env variable.
  - Remove the `blobStoragesState.getState` procedure and the Swarm fields from the app state.
  - Remove the Swarm blob data expiry indicator from the web app.

- [#1034](https://github.com/Blobscan/blobscan/pull/1034) [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update dependencies to remediate security advisories.

  - Upgrade Sentry, OpenTelemetry, Vitest, Next.js, bee-js and storage clients
  - Upgrade `@vercel/ncc` so the REST API bundle supports the new OpenTelemetry packages
  - Adapt the docs Markdoc loader to Next.js 16.3's SWC bundle layers
  - Remove the unused `@upstash/feedback` dependency

- [#1031](https://github.com/Blobscan/blobscan/pull/1031) [`7473c2d`](https://github.com/Blobscan/blobscan/commit/7473c2dd8f643a1f9fca60906c661994aa3dc19e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Upgrade the runtime to Node.js 24 LTS, tracking the latest 24.x patch release so Node.js security fixes are picked up automatically.

## 0.3.1

### Patch Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

## 0.3.0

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

## 0.2.0

### Minor Changes

- [#985](https://github.com/Blobscan/blobscan/pull/985) [`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add IPFS storage provider backed by blobscan-ipld

  Add a read-only IpfsStorage backend that retrieves blobs from a
  configurable IPFS gateway. CID references are registered externally
  via a new POST /blobs/ipfs-references endpoint,
  following the same pattern as the existing WeaveVM integration.
  Introduces a dedicated `ipfs` service auth role and
  IPFS_STORAGE_ENABLED / IPFS_STORAGE_GATEWAY_URL / IPFS_STORAGE_API_KEY /
  IPFS_API_KEY env vars.

## 0.1.2

### Patch Changes

- [#981](https://github.com/Blobscan/blobscan/pull/981) [`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add support for Google Cloud Storage signed URLs in blob API responses. When `GOOGLE_STORAGE_SIGNED_URLS_ENABLED` is set to `true`, the API returns time-limited signed URLs (1 hour) instead of public URLs for blobs stored in GCS, allowing private buckets to be used without exposing objects publicly. Defaults to `false`.

  **Heads-up — production rollout:** Blobscan-hosted instances will enable this flag in production to reduce egress costs from public-bucket traffic. Self-hosted operators relying on stable public URLs (e.g. external caches, third-party integrations) should keep `GOOGLE_STORAGE_SIGNED_URLS_ENABLED=false` and be aware that signed URLs expire after 1 hour.

  **Required permission:** the service account must have `roles/storage.objectViewer` (or equivalent signing permission) on the bucket. Without it, signing fails per request and the API logs an error and falls back to the original URL.

## 0.1.1

### Patch Changes

- [#975](https://github.com/Blobscan/blobscan/pull/975) [`5266dd8`](https://github.com/Blobscan/blobscan/commit/5266dd80b17e2af25120f5d0aaf06a685bee6345) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update funding page

## 0.1.0

### Minor Changes

- [#425](https://github.com/Blobscan/blobscan/pull/425) [`1cfb587`](https://github.com/Blobscan/blobscan/commit/1cfb587cf60503f202684f8fd30eddeb9179e48c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added sections with tutorials for running blobscan with kurtosis, kind and locally

## 0.0.3

### Patch Changes

- [#279](https://github.com/Blobscan/blobscan/pull/279) [`105e813`](https://github.com/Blobscan/blobscan/commit/105e8134660b8208f148a0482e6a4ecf41dee833) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed network name env var

## 0.0.2

### Patch Changes

- [#247](https://github.com/Blobscan/blobscan/pull/247) [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73) Thanks [@0xGabi](https://github.com/0xGabi)! - Set up changeset
