# @blobscan/rest-api-server

## 0.20.3

### Patch Changes

- Updated dependencies [[`3eb55b0`](https://github.com/Blobscan/blobscan/commit/3eb55b03970283281f4adf287cf1e9cd6c405ed9)]:
  - @blobscan/api@0.50.0

## 0.20.2

### Patch Changes

- Updated dependencies [[`d7a12bf`](https://github.com/Blobscan/blobscan/commit/d7a12bf184e3c7428a54183e247a707f6b415dde), [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de), [`5d39f33`](https://github.com/Blobscan/blobscan/commit/5d39f33604321c6af3820a26e20b3d37336876de), [`35b145e`](https://github.com/Blobscan/blobscan/commit/35b145ed8e6e5dce9ea52f23f84f3ec00bd4ccfa)]:
  - @blobscan/api@0.49.0
  - @blobscan/db@0.39.0
  - @blobscan/blob-propagator@0.11.10
  - @blobscan/blob-storage-manager@0.15.9
  - @blobscan/syncers@0.8.8

## 0.20.1

### Patch Changes

- Updated dependencies [[`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2)]:
  - @blobscan/chains@0.7.0
  - @blobscan/api@0.48.4

## 0.20.0

### Minor Changes

- [#1209](https://github.com/Blobscan/blobscan/pull/1209) [`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Build the blob data URLs of Swarm references from the new `SWARM_STORAGE_GATEWAY_URL` setting instead of a hardcoded public gateway. Unset, no URL is returned for them, so set it to `https://api.gateway.ethswarm.org` to keep the previous URLs

### Patch Changes

- Updated dependencies [[`731f269`](https://github.com/Blobscan/blobscan/commit/731f2691b6c70b4aea221a37b287f164257d1a86)]:
  - @blobscan/db@0.38.0
  - @blobscan/env@0.7.0
  - @blobscan/api@0.48.3
  - @blobscan/blob-propagator@0.11.9
  - @blobscan/blob-storage-manager@0.15.8
  - @blobscan/syncers@0.8.7

## 0.19.0

### Minor Changes

- [#1167](https://github.com/Blobscan/blobscan/pull/1167) [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Moved the cursor-paginated routes to `/v2` and added routes that return the transactions of a blob page by page.

  - Renamed `/v1/blocks`, `/v1/blobs` and `/v1/transactions` to `/v2/...` (`/v1` was never announced, so no alias is kept). The `/v2` routes are tagged `beta` in the OpenAPI document, so that they are grouped together in the Swagger UI, and can still change.
  - Added `GET /v2/blobs/{id}` (`blob.getByBlobIdV2`): the blob and the first page of its positions in transactions (`transactions` and `pagination`). It takes `ps` (default 50), `sort`, `type` and `expand` (`transaction`, `block`), but not `cursor` and not `count`.
  - Added `GET /v2/blobs/{id}/transactions` (`blob.getTransactionsByBlobId`): each page of the positions of a blob, with cursor pagination (`ps`, `cursor`, `count`, `sort`, `type`, `expand`). The `nextCursor` of `GET /v2/blobs/{id}` continues here, and the rows do not repeat the blob. With `count=true`, `totalTransactions` has the total. Only this route counts, because the total depends on the list parameters and is not a field of the blob.
  - The rows of both routes have the format of the items of `GET /v2/blobs` without the blob fields: the position (`txHash`, `index`, `txIndex` and the block fields), `transaction` with `expand=transaction` and `block` with `expand=block`.
  - `blob.getAdjacentBlob` returns the blob in the `getByBlobIdV2` format (with the first page for the given `expand` and `ps`), and takes an optional `versionedHash`: if the position has a different blob, it returns `NOT_FOUND`.

### Patch Changes

- [#1163](https://github.com/Blobscan/blobscan/pull/1163) [`328708b`](https://github.com/Blobscan/blobscan/commit/328708ba23e7bf627af9960b0911a16ea5fe8746) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed API startup failures from transformed response schemas when NODE_ENV is not production.
- Updated dependencies [[`adfdabe`](https://github.com/Blobscan/blobscan/commit/adfdabeb87f0169aade0991332614cca172027e5), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8), [`89b9005`](https://github.com/Blobscan/blobscan/commit/89b90054768a1ac78b68facfc863a812503ec7a8), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`c8902ae`](https://github.com/Blobscan/blobscan/commit/c8902aedc6c8c7adf0ba72e6f23b77f532cb19a9), [`fb6d0eb`](https://github.com/Blobscan/blobscan/commit/fb6d0eba084994714aa0dc7f0a657b441d4e3de6), [`bc2d646`](https://github.com/Blobscan/blobscan/commit/bc2d64635be79097d2b3ce3ffe40f16453c4ac7f), [`9afe716`](https://github.com/Blobscan/blobscan/commit/9afe716eb484da7b961d4f159787f213bb8fc839), [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782), [`78f7345`](https://github.com/Blobscan/blobscan/commit/78f734597411056e0a7e30570df59ddb60025782)]:
  - @blobscan/api@0.48.0
  - @blobscan/db@0.37.0
  - @blobscan/blob-propagator@0.11.8
  - @blobscan/blob-storage-manager@0.15.7
  - @blobscan/syncers@0.8.6

## 0.18.9

### Patch Changes

- Updated dependencies [[`1a47029`](https://github.com/Blobscan/blobscan/commit/1a47029397840460352f82ef880e2245e8833efc)]:
  - @blobscan/api@0.47.0
  - @blobscan/db@0.36.0
  - @blobscan/blob-propagator@0.11.7
  - @blobscan/blob-storage-manager@0.15.6
  - @blobscan/syncers@0.8.5

## 0.18.8

### Patch Changes

- Updated dependencies [[`4c22984`](https://github.com/Blobscan/blobscan/commit/4c229847291b2e5c0282f51b3607ba110d8bc92f), [`ab63265`](https://github.com/Blobscan/blobscan/commit/ab6326513ce3c066e8dc81be111753181ffb8579), [`d0d6d60`](https://github.com/Blobscan/blobscan/commit/d0d6d60ebe29184046b9f4827c9a7e21165df567)]:
  - @blobscan/rollups@0.11.0
  - @blobscan/db@0.35.1
  - @blobscan/api@0.46.2

## 0.18.7

### Patch Changes

- Updated dependencies [[`89b569a`](https://github.com/Blobscan/blobscan/commit/89b569a1fc6e5831e8b085f90be7d77e8ff7c658)]:
  - @blobscan/api@0.46.0

## 0.18.6

### Patch Changes

- Updated dependencies [[`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1), [`24db0b0`](https://github.com/Blobscan/blobscan/commit/24db0b05a5a84bb7cb970aaedf50bb327a63c0d1)]:
  - @blobscan/api@0.45.0
  - @blobscan/db@0.35.0
  - @blobscan/blob-propagator@0.11.6
  - @blobscan/blob-storage-manager@0.15.5
  - @blobscan/rollups@0.10.2
  - @blobscan/syncers@0.8.4

## 0.18.5

### Patch Changes

- Updated dependencies [[`a790102`](https://github.com/Blobscan/blobscan/commit/a790102c5e861dca9a574196655ffcc7be89d5ee), [`c4ca720`](https://github.com/Blobscan/blobscan/commit/c4ca720b071c2d1b398e5e87ef02a920d1c4158f), [`f885151`](https://github.com/Blobscan/blobscan/commit/f885151f21aa1c0ae12b67bb518e1b6f70d8f55c)]:
  - @blobscan/api@0.44.0

## 0.18.4

### Patch Changes

- Updated dependencies [[`87a63c2`](https://github.com/Blobscan/blobscan/commit/87a63c282bd33a97da0bb7e99ad222fa09d11b13), [`4c6d710`](https://github.com/Blobscan/blobscan/commit/4c6d7107e62a738467af716c342d1d0e1300291a), [`81e58ed`](https://github.com/Blobscan/blobscan/commit/81e58ed54718018337c7f6260aabcebfc54b78de), [`a943787`](https://github.com/Blobscan/blobscan/commit/a943787137d3eb62dc0ab248eb024e9f667be59b), [`b791ab2`](https://github.com/Blobscan/blobscan/commit/b791ab2d07cec44602d50407756e41bd9fa3af65)]:
  - @blobscan/db@0.34.0
  - @blobscan/api@0.43.1
  - @blobscan/chains@0.6.0
  - @blobscan/rollups@0.10.0
  - @blobscan/blob-propagator@0.11.5
  - @blobscan/blob-storage-manager@0.15.4
  - @blobscan/syncers@0.8.3

## 0.18.3

### Patch Changes

- Updated dependencies [[`7db40c7`](https://github.com/Blobscan/blobscan/commit/7db40c7ae3ee33b0a0c14ad9283c5878c8b818a0)]:
  - @blobscan/api@0.43.0
  - @blobscan/zod@0.2.0
  - @blobscan/blob-propagator@0.11.4
  - @blobscan/blob-storage-manager@0.15.3
  - @blobscan/db@0.33.1
  - @blobscan/env@0.6.1
  - @blobscan/logger@0.1.6
  - @blobscan/open-telemetry@0.0.12

## 0.18.2

### Patch Changes

- [#1055](https://github.com/Blobscan/blobscan/pull/1055) [`fab34cb`](https://github.com/Blobscan/blobscan/commit/fab34cb54ba58a24cf8f51e1bb5c7b0f6a592103) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix HIGH/CRITICAL vulnerabilities reported by Trivy.

  - Dagster: upgrade the locked `certifi`, `cryptography`, `filelock`, `fsspec`, `mako`, `oauthlib`, `pyasn1` and `urllib3`
  - Raise the `follow-redirects` override to 1.16.2

- Updated dependencies [[`e94615f`](https://github.com/Blobscan/blobscan/commit/e94615f794baeea4c6a8bcc4bc62f533d7272764), [`ce102bb`](https://github.com/Blobscan/blobscan/commit/ce102bb755b8578b9bdc1406a13f80063a9bce9f)]:
  - @blobscan/api@0.42.0
  - @blobscan/db@0.33.0
  - @blobscan/blob-propagator@0.11.3
  - @blobscan/blob-storage-manager@0.15.2
  - @blobscan/rollups@0.9.2
  - @blobscan/syncers@0.8.2

## 0.18.1

### Patch Changes

- Updated dependencies [[`ae21d79`](https://github.com/Blobscan/blobscan/commit/ae21d79f10a2e4a82d78767f49d2797e9470f120), [`0cb02ec`](https://github.com/Blobscan/blobscan/commit/0cb02ec3290ec5794d19aefc3341a1d55102793e), [`bc7c3a1`](https://github.com/Blobscan/blobscan/commit/bc7c3a1c29a29a8e0b77e615fbc2e4e2fcdfbd78)]:
  - @blobscan/api@0.41.0
  - @blobscan/db@0.32.0
  - @blobscan/blob-propagator@0.11.2
  - @blobscan/blob-storage-manager@0.15.1
  - @blobscan/rollups@0.9.1
  - @blobscan/syncers@0.8.1

## 0.18.0

### Minor Changes

- [#1037](https://github.com/Blobscan/blobscan/pull/1037) [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376) Thanks [@PJColombo](https://github.com/PJColombo)! - Remove the Swarm stamp job.

  - `SwarmStorage` reads the batch ID from `SWARM_BATCH_ID`. It does not read it from the database.
  - `SWARM_BATCH_ID` is required when `SWARM_STORAGE_ENABLED=true`.
  - Remove the `SWARM_STAMP_CRON_PATTERN` env variable.
  - Remove the `blobStoragesState.getState` procedure and the Swarm fields from the app state.
  - Remove the Swarm blob data expiry indicator from the web app.

- [#1043](https://github.com/Blobscan/blobscan/pull/1043) [`18fcbaa`](https://github.com/Blobscan/blobscan/commit/18fcbaa15f134143cb39cefa102a96b12d188795) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add `/healthz` and `/readyz` endpoints for liveness and readiness probes. Readiness checks Postgres and Redis and returns `503` when either dependency is unavailable.

  `/healthcheck` keeps working but is deprecated: use `/healthz` for liveness checks that must not depend on Postgres or Redis, and `/readyz` when a check should include both dependencies.

### Patch Changes

- [#1040](https://github.com/Blobscan/blobscan/pull/1040) [`db86816`](https://github.com/Blobscan/blobscan/commit/db86816e3da1c329e3c37236078c0faa2cc4ad5f) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix the `web` and `api` images crashing at start with `Cannot find module 'effect'`: copy the runtime dependencies of the Prisma 6.19 CLI that runs `migrate deploy`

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

- [#1041](https://github.com/Blobscan/blobscan/pull/1041) [`2d5dabf`](https://github.com/Blobscan/blobscan/commit/2d5dabf8fd955f154c8b2a88918281fc3fbd07f7) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replace `@vercel/ncc` with esbuild for the REST API production bundle. The ncc bundle of the tRPC 11 migration crashed at boot with `__webpack_modules__[w].call is not a function`.

- [#1034](https://github.com/Blobscan/blobscan/pull/1034) [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Update dependencies to remediate security advisories.

  - Upgrade Sentry, OpenTelemetry, Vitest, Next.js, bee-js and storage clients
  - Upgrade `@vercel/ncc` so the REST API bundle supports the new OpenTelemetry packages
  - Adapt the docs Markdoc loader to Next.js 16.3's SWC bundle layers
  - Remove the unused `@upstash/feedback` dependency

- [#1031](https://github.com/Blobscan/blobscan/pull/1031) [`7473c2d`](https://github.com/Blobscan/blobscan/commit/7473c2dd8f643a1f9fca60906c661994aa3dc19e) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Upgrade the runtime to Node.js 24 LTS, tracking the latest 24.x patch release so Node.js security fixes are picked up automatically.
- Updated dependencies [[`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`d3b4a09`](https://github.com/Blobscan/blobscan/commit/d3b4a0936cc14d896bf8b50d4c567603c85e43ac), [`1a3b53a`](https://github.com/Blobscan/blobscan/commit/1a3b53a63c9feaa66acc7799e7a2b2f3d435d0dc), [`18bd945`](https://github.com/Blobscan/blobscan/commit/18bd945b22118573de2288c53bd4d08ea4f51376), [`18fcbaa`](https://github.com/Blobscan/blobscan/commit/18fcbaa15f134143cb39cefa102a96b12d188795), [`eb91310`](https://github.com/Blobscan/blobscan/commit/eb9131019e73fd48376630b5afab9eed6898b43a)]:
  - @blobscan/api@0.40.0
  - @blobscan/blob-storage-manager@0.15.0
  - @blobscan/db@0.31.1
  - @blobscan/env@0.6.0
  - @blobscan/open-telemetry@0.0.11
  - @blobscan/zod@0.1.1
  - @blobscan/syncers@0.8.0
  - @blobscan/blob-propagator@0.11.1

## 0.17.0

### Minor Changes

- [#1028](https://github.com/Blobscan/blobscan/pull/1028) [`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415) Thanks [@PJColombo](https://github.com/PJColombo)! - Replaced the legacy `daily_stats` and `overall_stats` tables with the metrics tables that Dagster populates. The stats endpoints and the counts now read `daily_metrics` and `all_time_metrics`. Removed the legacy stats syncers, the stats aggregation CLI and the legacy parity check. The stats endpoints use the new metric names (for example, `totalBlobFee` is now `totalBlobBaseFee`), and their values can be `null`

### Patch Changes

- Updated dependencies [[`b9e38b8`](https://github.com/Blobscan/blobscan/commit/b9e38b8b90cf354ea306f543f7d8f0679a802415)]:
  - @blobscan/api@0.39.0
  - @blobscan/db@0.31.0
  - @blobscan/syncers@0.7.0
  - @blobscan/env@0.5.0
  - @blobscan/blob-propagator@0.11.0
  - @blobscan/blob-storage-manager@0.14.0
  - @blobscan/rollups@0.9.0

## 0.16.5

### Patch Changes

- Updated dependencies [[`501fc9b`](https://github.com/Blobscan/blobscan/commit/501fc9b820a3390d086cbbfea272faeae007c1e5), [`d5db628`](https://github.com/Blobscan/blobscan/commit/d5db6280a013b4c6b12b7db5f743215487fcadba), [`332f0b9`](https://github.com/Blobscan/blobscan/commit/332f0b9edd8d4195223e24317101b01d479b7f85)]:
  - @blobscan/db@0.30.0
  - @blobscan/api@0.38.0
  - @blobscan/blob-propagator@0.10.0
  - @blobscan/blob-storage-manager@0.13.0
  - @blobscan/rollups@0.8.0
  - @blobscan/syncers@0.6.8

## 0.16.4

### Patch Changes

- [`7aabab6`](https://github.com/Blobscan/blobscan/commit/7aabab66121ef2f95888598f58a6d9cf69241df5) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add optional `IPFS_STORAGE_INTERNAL_GATEWAY_URL` so IPFS-backed blob reads can use an internal gateway address separate from the public `IPFS_STORAGE_GATEWAY_URL` used to build user-facing blob links. Without this, deployments where the public gateway URL points back at the service's own public domain caused every IPFS-backed blob read to round-trip out to the internet and back to fetch its own data.

- Updated dependencies [[`7aabab6`](https://github.com/Blobscan/blobscan/commit/7aabab66121ef2f95888598f58a6d9cf69241df5)]:
  - @blobscan/blob-storage-manager@0.12.1
  - @blobscan/env@0.4.1

## 0.16.3

### Patch Changes

- [`fd0c601`](https://github.com/Blobscan/blobscan/commit/fd0c60164f60539d5b63eaac6103c98e15e9679b) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed the API logging internal proxy IPs to Matomo. The client-IP helper now relies on Express's `trust proxy` setting (configured from `TRUSTED_PROXIES`) via `req.ip` instead of reading the left-most `x-forwarded-for` entry directly, so it correctly resolves the real client IP behind internal proxy hops.

## 0.16.2

### Patch Changes

- [`6726c0d`](https://github.com/Blobscan/blobscan/commit/6726c0d1ca94e0865ff00b565e333925edd48d9c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Declared the `TRUSTED_PROXIES` env var in the Turbo config so Turbo accounts for it in task caching and no longer warns about an undeclared runtime env var.

## 0.16.1

### Patch Changes

- [#1002](https://github.com/Blobscan/blobscan/pull/1002) [`b954d1e`](https://github.com/Blobscan/blobscan/commit/b954d1ec7f899da8b09f53959c38e7f170e58b10) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fixed slow GET /blocks queries when filtering by slot range by ordering on `slot` instead of `number` (~9.5s → ~5ms). Fixed a REST API crash from the Matomo middleware calling the non-existent `logger.warning()`.

- Updated dependencies [[`68d6570`](https://github.com/Blobscan/blobscan/commit/68d6570999479564e9a8acded06b431812eb1ae3), [`f9accce`](https://github.com/Blobscan/blobscan/commit/f9acccec34b8c34e2cea93989f626eab96b0ca1a), [`b954d1e`](https://github.com/Blobscan/blobscan/commit/b954d1ec7f899da8b09f53959c38e7f170e58b10)]:
  - @blobscan/db@0.29.1
  - @blobscan/api@0.37.1

## 0.16.0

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
  - @blobscan/api@0.37.0
  - @blobscan/db@0.29.0
  - @blobscan/env@0.4.0
  - @blobscan/rollups@0.7.0
  - @blobscan/syncers@0.6.7

## 0.15.0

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
  - @blobscan/api@0.36.0
  - @blobscan/blob-propagator@0.8.0
  - @blobscan/blob-storage-manager@0.11.0
  - @blobscan/rollups@0.6.0
  - @blobscan/syncers@0.6.6

## 0.14.0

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

- Updated dependencies [[`8c1375d`](https://github.com/Blobscan/blobscan/commit/8c1375d7230cf4ca47ef4b37237c21d748d84264), [`4541f90`](https://github.com/Blobscan/blobscan/commit/4541f904031ffbcdde29c6cded0aa173efc65251)]:
  - @blobscan/blob-storage-manager@0.10.0
  - @blobscan/api@0.35.0
  - @blobscan/db@0.27.0
  - @blobscan/blob-propagator@0.7.0
  - @blobscan/rollups@0.5.0
  - @blobscan/syncers@0.6.5

## 0.13.0

### Minor Changes

- [#981](https://github.com/Blobscan/blobscan/pull/981) [`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add support for Google Cloud Storage signed URLs in blob API responses. When `GOOGLE_STORAGE_SIGNED_URLS_ENABLED` is set to `true`, the API returns time-limited signed URLs (1 hour) instead of public URLs for blobs stored in GCS, allowing private buckets to be used without exposing objects publicly. Defaults to `false`.

  **Heads-up — production rollout:** Blobscan-hosted instances will enable this flag in production to reduce egress costs from public-bucket traffic. Self-hosted operators relying on stable public URLs (e.g. external caches, third-party integrations) should keep `GOOGLE_STORAGE_SIGNED_URLS_ENABLED=false` and be aware that signed URLs expire after 1 hour.

  **Required permission:** the service account must have `roles/storage.objectViewer` (or equivalent signing permission) on the bucket. Without it, signing fails per request and the API logs an error and falls back to the original URL.

### Patch Changes

- Updated dependencies [[`7eb4941`](https://github.com/Blobscan/blobscan/commit/7eb494149a56764148cbca2271c9a05586781564), [`904831c`](https://github.com/Blobscan/blobscan/commit/904831cc5f3507fc1488a16ff952469281654500)]:
  - @blobscan/api@0.34.0
  - @blobscan/blob-storage-manager@0.9.0
  - @blobscan/env@0.3.0
  - @blobscan/blob-propagator@0.6.6

## 0.12.6

### Patch Changes

- [#979](https://github.com/Blobscan/blobscan/pull/979) [`d25f65e`](https://github.com/Blobscan/blobscan/commit/d25f65e898120ecb2bdd187e4a73b3759246684a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Fix Matomo unique visitor tracking by sending a stable `cid` (visitor ID) per client. Authenticated clients get a deterministic ID derived from their bearer token hash; anonymous clients fall back to an IP + User-Agent hash. Authenticated clients also get `uid` for cross-session tracking. Also fixed `pf_srv` to correctly measure request duration.

## 0.12.5

### Patch Changes

- [#956](https://github.com/Blobscan/blobscan/pull/956) [`4086f22`](https://github.com/Blobscan/blobscan/commit/4086f220a5265cfaac33da955c2a08425825265e) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where Matomo tracking requests were incorrectly filtered due to path matching errors

## 0.12.4

### Patch Changes

- [#954](https://github.com/Blobscan/blobscan/pull/954) [`07569cb`](https://github.com/Blobscan/blobscan/commit/07569cbeb0bbcb358c1bbb36e2448e81285c1f54) Thanks [@PJColombo](https://github.com/PJColombo)! - - Fixed an issue where Matomo tracking errors were not handled properly

## 0.12.3

### Patch Changes

- [#952](https://github.com/Blobscan/blobscan/pull/952) [`f506b01`](https://github.com/Blobscan/blobscan/commit/f506b016f4c32feb3dfb4b1ee7da76e09de53821) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where the REST API could crash if auxiliary blob storages failed to initialize, even when the main storage was available

- Updated dependencies [[`f506b01`](https://github.com/Blobscan/blobscan/commit/f506b016f4c32feb3dfb4b1ee7da76e09de53821)]:
  - @blobscan/logger@0.1.5

## 0.12.2

### Patch Changes

- Updated dependencies [[`47834ec`](https://github.com/Blobscan/blobscan/commit/47834eca90ac2bb0fb1dae7532aacc9d42e5a6e6)]:
  - @blobscan/api@0.33.0

## 0.12.1

### Patch Changes

- [#948](https://github.com/Blobscan/blobscan/pull/948) [`5c4a86a`](https://github.com/Blobscan/blobscan/commit/5c4a86a1a2870defd1d8708ac7f0faaf725a18c5) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for method-specific exclusions. Now filters out `PUT` and `POST` requests for `/indexer` and `/blockchain-sync-state` to prevent internal sync traffic from polluting analytics

## 0.12.0

### Minor Changes

- [#940](https://github.com/Blobscan/blobscan/pull/940) [`28f83b8`](https://github.com/Blobscan/blobscan/commit/28f83b856aa72f36794ecbfed27a454102146b08) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Matomo analytics tracking

### Patch Changes

- [#947](https://github.com/Blobscan/blobscan/pull/947) [`5315170`](https://github.com/Blobscan/blobscan/commit/53151704262f5d3a7a0297ec207f2915f7bfe27c) Thanks [@PJColombo](https://github.com/PJColombo)! - Excluded indexer requests from Matomo tracking

- [#941](https://github.com/Blobscan/blobscan/pull/941) [`9d43fa6`](https://github.com/Blobscan/blobscan/commit/9d43fa68ab81404f793439a06c9bbf8d6e37a25b) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated Matomo tracking requests to use POST instead of GET, allowing the auth token to be sent securely in the request body

- Updated dependencies [[`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`3032c6c`](https://github.com/Blobscan/blobscan/commit/3032c6cbb210b58cd7eda703210c0b8712711c8f), [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082), [`c0187fc`](https://github.com/Blobscan/blobscan/commit/c0187fc2b7b6d663c2e4d0cae6eceefdb292d082), [`2f8b37b`](https://github.com/Blobscan/blobscan/commit/2f8b37bad10da132d741d057fc543c206bfc3e1b), [`6617338`](https://github.com/Blobscan/blobscan/commit/66173389e9c61e845d71aa01191d59469cbf039d), [`698d943`](https://github.com/Blobscan/blobscan/commit/698d9438c035a5a9944b01d203e041faaee8231c), [`40536aa`](https://github.com/Blobscan/blobscan/commit/40536aaf21d8f859fb427becba4dbfbae8a7a4ec)]:
  - @blobscan/api@0.32.0
  - @blobscan/rollups@0.4.2

## 0.11.2

### Patch Changes

- Updated dependencies [[`fea097f`](https://github.com/Blobscan/blobscan/commit/fea097f1ba88dae6639a93f975a19dea7ce16107)]:
  - @blobscan/db@0.26.0
  - @blobscan/api@0.31.2
  - @blobscan/blob-propagator@0.6.5
  - @blobscan/blob-storage-manager@0.8.3
  - @blobscan/rollups@0.4.1
  - @blobscan/syncers@0.6.4

## 0.11.1

### Patch Changes

- Updated dependencies [[`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4), [`d752744`](https://github.com/Blobscan/blobscan/commit/d752744ac75f65bc53ceb32dc181d11b1f020ef4), [`1e87f0e`](https://github.com/Blobscan/blobscan/commit/1e87f0ec6a9c94adb4fbecea7e6780f1ea1ff4ad), [`52ed449`](https://github.com/Blobscan/blobscan/commit/52ed449be8721dcf9352a9222cf087be2e6ba6bc)]:
  - @blobscan/api@0.31.1
  - @blobscan/rollups@0.4.0
  - @blobscan/db@0.25.0
  - @blobscan/blob-propagator@0.6.4
  - @blobscan/blob-storage-manager@0.8.2
  - @blobscan/syncers@0.6.3

## 0.11.0

### Minor Changes

- [#916](https://github.com/Blobscan/blobscan/pull/916) [`dc1c80b`](https://github.com/Blobscan/blobscan/commit/dc1c80b1d1e584265e9021bd22a6500801073e55) Thanks [@PJColombo](https://github.com/PJColombo)! - Bumped request body size limit to 8MB to support Fusaka's increased blob payload size

- [#916](https://github.com/Blobscan/blobscan/pull/916) [`dc1c80b`](https://github.com/Blobscan/blobscan/commit/dc1c80b1d1e584265e9021bd22a6500801073e55) Thanks [@PJColombo](https://github.com/PJColombo)! - Adds an Express error-handling middleware and process-level handlers for uncaught exceptions and unhandled promise rejections.

### Patch Changes

- [#916](https://github.com/Blobscan/blobscan/pull/916) [`dc1c80b`](https://github.com/Blobscan/blobscan/commit/dc1c80b1d1e584265e9021bd22a6500801073e55) Thanks [@PJColombo](https://github.com/PJColombo)! - Prevented leaking internal 500 error details by returning a generic internal server error message to clients.

- [#916](https://github.com/Blobscan/blobscan/pull/916) [`dc1c80b`](https://github.com/Blobscan/blobscan/commit/dc1c80b1d1e584265e9021bd22a6500801073e55) Thanks [@PJColombo](https://github.com/PJColombo)! - Prevented logging non-500 errors as error-level logs.

## 0.10.0

### Minor Changes

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated all network blob params calls

### Patch Changes

- [#915](https://github.com/Blobscan/blobscan/pull/915) [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `network-blob-config` package to `chains

- Updated dependencies [[`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9), [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33), [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9)]:
  - @blobscan/chains@0.4.0
  - @blobscan/api@0.31.0
  - @blobscan/db@0.24.0
  - @blobscan/blob-propagator@0.6.3
  - @blobscan/blob-storage-manager@0.8.1
  - @blobscan/syncers@0.6.2

## 0.9.0

### Minor Changes

- [#905](https://github.com/Blobscan/blobscan/pull/905) [`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added support for swarmy cloud blob storage

### Patch Changes

- [#911](https://github.com/Blobscan/blobscan/pull/911) [`85772c4`](https://github.com/Blobscan/blobscan/commit/85772c4e6cb493ef0f5c3bbb3f540b6c0c63dc7b) Thanks [@PJColombo](https://github.com/PJColombo)! - Increased request body size limit

- Updated dependencies [[`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c), [`183ff80`](https://github.com/Blobscan/blobscan/commit/183ff805884a17e56d84bf7710a1ccaa122b117c), [`779fafa`](https://github.com/Blobscan/blobscan/commit/779fafafc590ff2b0e98d72feb3af003095a8cf6), [`96fd3b9`](https://github.com/Blobscan/blobscan/commit/96fd3b9ba660f48b3329ba019abd244fe9d82c9c), [`5f30a43`](https://github.com/Blobscan/blobscan/commit/5f30a435c2ded5d3c36b3c39b88ca8a582f19def)]:
  - @blobscan/db@0.23.0
  - @blobscan/blob-storage-manager@0.8.0
  - @blobscan/api@0.30.2
  - @blobscan/blob-propagator@0.6.2
  - @blobscan/syncers@0.6.1
  - @blobscan/logger@0.1.4

## 0.8.3

### Patch Changes

- Updated dependencies [[`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3), [`606c2c0`](https://github.com/Blobscan/blobscan/commit/606c2c0faa054be1848f89901c25b4f70196f396), [`b03b099`](https://github.com/Blobscan/blobscan/commit/b03b09921556f30bb7c0aad6f06215161e7e12a3)]:
  - @blobscan/api@0.30.0

## 0.8.2

### Patch Changes

- [#895](https://github.com/Blobscan/blobscan/pull/895) [`c497d51`](https://github.com/Blobscan/blobscan/commit/c497d51241512dc5c09f19cba65f0424295e146a) Thanks [@PJColombo](https://github.com/PJColombo)! - Updated to use a singleton Redis client for trpc middleware and blob propagator service

- Updated dependencies [[`5df65d3`](https://github.com/Blobscan/blobscan/commit/5df65d3387b2e66ef40aa941aebcd2f239405874), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`c497d51`](https://github.com/Blobscan/blobscan/commit/c497d51241512dc5c09f19cba65f0424295e146a), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b), [`54cdc87`](https://github.com/Blobscan/blobscan/commit/54cdc8763def3ee798e8b34c39eef4a5a93f8d1b)]:
  - @blobscan/api@0.29.0
  - @blobscan/db@0.22.0
  - @blobscan/blob-storage-manager@0.7.0
  - @blobscan/syncers@0.6.0
  - @blobscan/blob-propagator@0.6.1

## 0.8.1

### Patch Changes

- Updated dependencies [[`64ac4eb`](https://github.com/Blobscan/blobscan/commit/64ac4eb9a5b832e8b68c580c179d1c83f291f6cc)]:
  - @blobscan/blob-propagator@0.6.0
  - @blobscan/api@0.28.1

## 0.8.0

### Minor Changes

- [#876](https://github.com/Blobscan/blobscan/pull/876) [`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for blob propagation reconciliation worker

- [#882](https://github.com/Blobscan/blobscan/pull/882) [`f483bcc`](https://github.com/Blobscan/blobscan/commit/f483bcc6fe2412b059ee4bc16d9029e836372e6a) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed an issue where exceptions occuring during REST API setup weren't being captured

### Patch Changes

- [#879](https://github.com/Blobscan/blobscan/pull/879) [`b0ca3c0`](https://github.com/Blobscan/blobscan/commit/b0ca3c09527cbb961921bd6298afd116e9b60482) Thanks [@PJColombo](https://github.com/PJColombo)! - Resolved an issue where the primary blob storage for the blob propagator was created even if it was not enabled

- Updated dependencies [[`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad), [`3fe35fe`](https://github.com/Blobscan/blobscan/commit/3fe35fe61eb3d2bae5f37e79b9a3921c7e59ba5a), [`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad), [`242ac1e`](https://github.com/Blobscan/blobscan/commit/242ac1e782cdb13b1867e199eb8c6c5f1a4d5dad)]:
  - @blobscan/blob-propagator@0.6.1
  - @blobscan/api@0.29.0
  - @blobscan/db@0.21.0
  - @blobscan/blob-storage-manager@0.7.0
  - @blobscan/syncers@0.5.3

## 0.7.3

### Patch Changes

- Updated dependencies [[`77437ef`](https://github.com/Blobscan/blobscan/commit/77437ef5b3cfd26dfed0becd7d6f313373f8e4f4)]:
  - @blobscan/api@0.27.0
  - @blobscan/db@0.20.0
  - @blobscan/blob-propagator@0.4.2
  - @blobscan/blob-storage-manager@0.6.3
  - @blobscan/syncers@0.5.2

## 0.7.2

### Patch Changes

- Updated dependencies [[`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b), [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b), [`93dbcc1`](https://github.com/Blobscan/blobscan/commit/93dbcc1f99da33132c0d8ad7f94fd16d4836c12b)]:
  - @blobscan/db@0.19.0
  - @blobscan/api@0.26.0
  - @blobscan/blob-propagator@0.4.1
  - @blobscan/blob-storage-manager@0.6.2
  - @blobscan/syncers@0.5.1

## 0.7.1

### Patch Changes

- Updated dependencies [[`bd0efa3`](https://github.com/Blobscan/blobscan/commit/bd0efa3d3e3ee46305e45cac552c238d0568b6fa)]:
  - @blobscan/api@0.25.0

## 0.7.0

### Minor Changes

- [#837](https://github.com/Blobscan/blobscan/pull/837) [`3518952`](https://github.com/Blobscan/blobscan/commit/3518952f41d9c0a221e30c33a58578dde6fd1ed9) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for prioritizing blob propagation jobs

### Patch Changes

- Updated dependencies [[`02ef0a0`](https://github.com/Blobscan/blobscan/commit/02ef0a00401dc5f0d9f591f23ed0187060189431), [`3518952`](https://github.com/Blobscan/blobscan/commit/3518952f41d9c0a221e30c33a58578dde6fd1ed9), [`5c786c5`](https://github.com/Blobscan/blobscan/commit/5c786c5c521a7f44f8bc88d5622fc26f311a2dfb)]:
  - @blobscan/api@0.24.0
  - @blobscan/blob-propagator@0.4.0

## 0.6.0

### Minor Changes

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Instantiated Blob Storage Manager and Propagator instead of relying on shared singleton

- [#833](https://github.com/Blobscan/blobscan/pull/833) [`52b89d6`](https://github.com/Blobscan/blobscan/commit/52b89d6a90200eea5647c49bb5fba8c0b0ff1529) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for configurating blob retention mode on blob propagator

- [#831](https://github.com/Blobscan/blobscan/pull/831) [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e) Thanks [@PJColombo](https://github.com/PJColombo)! - Added separate router entrypoints for Web and REST API apps

### Patch Changes

- Updated dependencies [[`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`095564d`](https://github.com/Blobscan/blobscan/commit/095564d18b1200243ea272df1be55c4567978834), [`d579a78`](https://github.com/Blobscan/blobscan/commit/d579a788f6baa152ffca3344fc5207ecd2d104a4), [`f64d961`](https://github.com/Blobscan/blobscan/commit/f64d961a166cc6fe4ae9397d2d54b24c3764f13d), [`52b89d6`](https://github.com/Blobscan/blobscan/commit/52b89d6a90200eea5647c49bb5fba8c0b0ff1529), [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`a0e25c0`](https://github.com/Blobscan/blobscan/commit/a0e25c0a1d51d382b6083bd6476e7923a9931c1e), [`d579a78`](https://github.com/Blobscan/blobscan/commit/d579a788f6baa152ffca3344fc5207ecd2d104a4)]:
  - @blobscan/api@0.24.0
  - @blobscan/blob-propagator@0.3.0
  - @blobscan/blob-storage-manager@0.6.0
  - @blobscan/env@0.2.0
  - @blobscan/db@0.18.1
  - @blobscan/logger@0.1.3
  - @blobscan/open-telemetry@0.0.10

## 0.5.3

### Patch Changes

- Updated dependencies [[`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e), [`052da7e`](https://github.com/Blobscan/blobscan/commit/052da7e93a3c3289ec67097b8f8bc34315d84b2e), [`783216a`](https://github.com/Blobscan/blobscan/commit/783216ad98c611c84642fa776a9ea35db3d97d5e), [`052da7e`](https://github.com/Blobscan/blobscan/commit/052da7e93a3c3289ec67097b8f8bc34315d84b2e), [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2), [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50), [`46a9699`](https://github.com/Blobscan/blobscan/commit/46a96994f5fd01ff1cf109f2c561203bfb475f50), [`3564e6e`](https://github.com/Blobscan/blobscan/commit/3564e6e79bc187b6bcb8cf99d901dfd9b233afb2)]:
  - @blobscan/api@0.23.0
  - @blobscan/syncers@0.5.0
  - @blobscan/price-feed@0.1.0

## 0.5.2

### Patch Changes

- Updated dependencies [[`3b54479`](https://github.com/Blobscan/blobscan/commit/3b54479da9d7e49398bd8f2b6ad8882b9fcb7a24), [`969ab8f`](https://github.com/Blobscan/blobscan/commit/969ab8f757b77698ebd855425541ef209295d3c8)]:
  - @blobscan/syncers@0.4.2
  - @blobscan/api@0.22.0

## 0.5.1

### Patch Changes

- Updated dependencies [[`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92), [`c4a2693`](https://github.com/Blobscan/blobscan/commit/c4a26939cd270c3f9bc5c57d37a01f83f59981fc), [`186aa87`](https://github.com/Blobscan/blobscan/commit/186aa873c0970d9717cb04db1a6ad4adeb1faf92)]:
  - @blobscan/api@0.21.0
  - @blobscan/syncers@0.4.1

## 0.5.0

### Minor Changes

- [#731](https://github.com/Blobscan/blobscan/pull/731) [`29b205a`](https://github.com/Blobscan/blobscan/commit/29b205a0e096a7cf42f26554c2f4818c94303295) Thanks [@luis-herasme](https://github.com/luis-herasme)! - Added ETH price syncer

### Patch Changes

- Updated dependencies [[`29b205a`](https://github.com/Blobscan/blobscan/commit/29b205a0e096a7cf42f26554c2f4818c94303295), [`b6217e8`](https://github.com/Blobscan/blobscan/commit/b6217e810f77d105df356b866d5df432a96d88ab)]:
  - @blobscan/syncers@0.4.0
  - @blobscan/api@0.20.0

## 0.4.9

### Patch Changes

- [#742](https://github.com/Blobscan/blobscan/pull/742) [`4c1c659`](https://github.com/Blobscan/blobscan/commit/4c1c65947589a9d3a2e790409d07a6b94a32f6cf) Thanks [@PJColombo](https://github.com/PJColombo)! - Increased maximum request body size allowed

- Updated dependencies [[`8e4633e`](https://github.com/Blobscan/blobscan/commit/8e4633eee4c0b736819d56ef6dc701d3df42d04d), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf), [`82ca4dd`](https://github.com/Blobscan/blobscan/commit/82ca4dd8b01b275bedbfca5dcc918f6acc4ecfdf)]:
  - @blobscan/api@0.19.0
  - @blobscan/syncers@0.3.5

## 0.4.8

### Patch Changes

- Updated dependencies [[`9f88066`](https://github.com/Blobscan/blobscan/commit/9f88066f7445d3bfddc9088fe7078a9d53d9828e), [`242af90`](https://github.com/Blobscan/blobscan/commit/242af90b145ec95277172dc1a74ebb222231e58a), [`b90971b`](https://github.com/Blobscan/blobscan/commit/b90971b1415e32c23c530feff1fc2dd1560d377d), [`95f8043`](https://github.com/Blobscan/blobscan/commit/95f8043f253e83d37e224ccfd63f4c61088af4c2), [`27cddc4`](https://github.com/Blobscan/blobscan/commit/27cddc45aeb593d1dd9a1c693d5bfe69b6569f9a)]:
  - @blobscan/api@0.18.0
  - @blobscan/syncers@0.3.4

## 0.4.7

### Patch Changes

- Updated dependencies [[`e1421f6`](https://github.com/Blobscan/blobscan/commit/e1421f64443ee6c9395bdc43e0cd29e7fc81e256), [`6a06872`](https://github.com/Blobscan/blobscan/commit/6a06872d13de893f821200b3541567b413916c9a)]:
  - @blobscan/api@0.17.0
  - @blobscan/env@0.1.0
  - @blobscan/syncers@0.3.3
  - @blobscan/logger@0.1.2
  - @blobscan/open-telemetry@0.0.9

## 0.4.6

### Patch Changes

- Updated dependencies [[`025484b`](https://github.com/Blobscan/blobscan/commit/025484be6b12344cfa5a40cda963827aa60cb1e3), [`0922d8b`](https://github.com/Blobscan/blobscan/commit/0922d8ba3af90b9d798db5a3e83d3b2203c00af5), [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca), [`ca30a0f`](https://github.com/Blobscan/blobscan/commit/ca30a0f03c11dfc0c4a25d18fdde2365458b17ca)]:
  - @blobscan/api@0.16.0
  - @blobscan/syncers@0.3.2

## 0.4.5

### Patch Changes

- Updated dependencies [[`76bd799`](https://github.com/Blobscan/blobscan/commit/76bd7990ea36b2826924cdbec6ddc660e96b1a17)]:
  - @blobscan/api@0.15.0

## 0.4.4

### Patch Changes

- Updated dependencies [[`78468dd`](https://github.com/Blobscan/blobscan/commit/78468ddcb6b30b889dfcd8cf87f8770202143efc), [`dd75d56`](https://github.com/Blobscan/blobscan/commit/dd75d56d8ce2ef881c55ac843d9e9937939d671b)]:
  - @blobscan/api@0.14.0
  - @blobscan/syncers@0.3.1

## 0.4.3

### Patch Changes

- Updated dependencies [[`7240bba`](https://github.com/Blobscan/blobscan/commit/7240bba44dfa65d208cd027d723d9fb7a2f988f7), [`c6dba39`](https://github.com/Blobscan/blobscan/commit/c6dba39665ce1df135d1f4b6ae2a324a936370b3), [`dc3afe7`](https://github.com/Blobscan/blobscan/commit/dc3afe795cebba83d7637f4c2866aafbcf009309), [`4bc7884`](https://github.com/Blobscan/blobscan/commit/4bc78848b57d2c2cfe6053a34ec2bc3e85cacfcf), [`04565b2`](https://github.com/Blobscan/blobscan/commit/04565b28b4dd27dae6800f059959cc7d0d3e1026), [`bbf5111`](https://github.com/Blobscan/blobscan/commit/bbf5111afe84d70ada171de191f7095d2af518da), [`a84b544`](https://github.com/Blobscan/blobscan/commit/a84b5443b32e5a5cea76cedb2ba50c11742f24a7), [`bd8a4cb`](https://github.com/Blobscan/blobscan/commit/bd8a4cbb0840780b95c48fbdcaa68c711242558d), [`03fb6b0`](https://github.com/Blobscan/blobscan/commit/03fb6b0d3291a85e80cbdab6cb497b782b17e7e8), [`3507a88`](https://github.com/Blobscan/blobscan/commit/3507a88edc5a9648664fba59f78481ecdc4ca77b), [`6eb69e8`](https://github.com/Blobscan/blobscan/commit/6eb69e8c6ba1450519b13c12255749fd36c62bee)]:
  - @blobscan/api@0.13.0
  - @blobscan/syncers@0.3.0

## 0.4.2

### Patch Changes

- Updated dependencies [[`8d27043`](https://github.com/Blobscan/blobscan/commit/8d27043ea464c34cfeef29ae996fca0ee6d2c1ab), [`634274b`](https://github.com/Blobscan/blobscan/commit/634274bd0940f081d8faa54fd68a892e450ae7ad)]:
  - @blobscan/api@0.12.0
  - @blobscan/syncers@0.2.1

## 0.4.1

### Patch Changes

- Updated dependencies [[`f86465f`](https://github.com/Blobscan/blobscan/commit/f86465f88fb46150b5fbf7623a9d7242c06490c2), [`28a9642`](https://github.com/Blobscan/blobscan/commit/28a96423215afdfeb89850d2ebcb17180f3ff7c4)]:
  - @blobscan/api@0.11.0

## 0.4.0

### Minor Changes

- [#411](https://github.com/Blobscan/blobscan/pull/411) [`e74971f`](https://github.com/Blobscan/blobscan/commit/e74971f8cf198d33d62b41451d3dc096e66070ae) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Added Swarm stamp syncer

- [#411](https://github.com/Blobscan/blobscan/pull/411) [`3393953`](https://github.com/Blobscan/blobscan/commit/33939533cf153b8caefff1b70c6dca5a6fe5c53b) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Refactored the stats syncer package to support general-purpose synchronization workers/queues.

  Key changes include:

      •	Renamed the package to syncers.
      •	Exported each syncer directly, removing the StatsSyncer managing entity.

### Patch Changes

- [#412](https://github.com/Blobscan/blobscan/pull/412) [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Replaced local environment variables with the `@blobscan/env` package

- Updated dependencies [[`a00fdbb`](https://github.com/Blobscan/blobscan/commit/a00fdbb08a5d17a07e7a4f759572fd598ccf7ce7), [`fb9c084`](https://github.com/Blobscan/blobscan/commit/fb9c08409ff43f2be14197bf0db9f5a2d2965ee9), [`253e5c4`](https://github.com/Blobscan/blobscan/commit/253e5c480f988993730b30197444a63c39fc9735), [`49455b8`](https://github.com/Blobscan/blobscan/commit/49455b86282dac56692085751e28494773e274ae), [`89d80a8`](https://github.com/Blobscan/blobscan/commit/89d80a83257659074c6e3da2e4dfb0f87842a5b8), [`3393953`](https://github.com/Blobscan/blobscan/commit/33939533cf153b8caefff1b70c6dca5a6fe5c53b), [`e2bc7cc`](https://github.com/Blobscan/blobscan/commit/e2bc7ccb0cedf74fd1811f6ba76f672d67218e84), [`097f5d5`](https://github.com/Blobscan/blobscan/commit/097f5d5be60a2bfb82faf8731e1901144abf125a)]:
  - @blobscan/api@0.10.0
  - @blobscan/syncers@0.2.0
  - @blobscan/open-telemetry@0.0.8
  - @blobscan/logger@0.1.1

## 0.3.9

### Patch Changes

- Updated dependencies [[`9d2e6ac`](https://github.com/Blobscan/blobscan/commit/9d2e6aca545a3dde9be5742afbe71b12d675420c)]:
  - @blobscan/api@0.9.0
  - @blobscan/stats-syncer@0.1.8

## 0.3.8

### Patch Changes

- [#395](https://github.com/Blobscan/blobscan/pull/395) [`c928ae0`](https://github.com/Blobscan/blobscan/commit/c928ae0ef914944c4dc3c27b0b7b4e725a92bcfd) Thanks [@PJColombo](https://github.com/PJColombo)! - Used custom logger

- Updated dependencies [[`0a61aec`](https://github.com/Blobscan/blobscan/commit/0a61aec545fa1b3b7a44b2a7c9e9a8e8250c1362), [`b1141b1`](https://github.com/Blobscan/blobscan/commit/b1141b1ca369ee8c3d02c4cb3dd4e47ebca08120), [`72e4b96`](https://github.com/Blobscan/blobscan/commit/72e4b963e2e735156032467554e6cc3cd311097e), [`737272d`](https://github.com/Blobscan/blobscan/commit/737272d6312bd478b1662133b875b50457694f10), [`ffbb8e6`](https://github.com/Blobscan/blobscan/commit/ffbb8e6074878e30c9aa5ac8e774dbbb8060fb96), [`7bb6f49`](https://github.com/Blobscan/blobscan/commit/7bb6f4912c89d0dd436e325677c801200e32edba), [`57723f3`](https://github.com/Blobscan/blobscan/commit/57723f351f4a63a5b86558e447ee5d6fe2f947c8), [`514784a`](https://github.com/Blobscan/blobscan/commit/514784a743937dc2d1af1ed533e90fef3b3aa057), [`1cce838`](https://github.com/Blobscan/blobscan/commit/1cce8387e28488946b83c5a8a36a2e0db1d595c9), [`5ffb8ca`](https://github.com/Blobscan/blobscan/commit/5ffb8ca355bfcd02393a3b40e89b9d7a1a5a05e8), [`d7a760d`](https://github.com/Blobscan/blobscan/commit/d7a760da302ce01f1f6f1072d98a10cc100dc1f5)]:
  - @blobscan/logger@0.1.0
  - @blobscan/zod@0.1.0
  - @blobscan/api@0.8.1
  - @blobscan/open-telemetry@0.0.7
  - @blobscan/stats-syncer@0.1.7

## 0.3.7

### Patch Changes

- [#367](https://github.com/Blobscan/blobscan/pull/367) [`d185c88`](https://github.com/Blobscan/blobscan/commit/d185c88ac2d757ab621e88797f5a8bf644b99072) Thanks [@PJColombo](https://github.com/PJColombo)! - Set up sentry

- Updated dependencies [[`d8551d2`](https://github.com/Blobscan/blobscan/commit/d8551d2eeea50fde3c6fbc4f4773c59be89a44a8)]:
  - @blobscan/api@0.8.0
  - @blobscan/stats-syncer@0.1.6

## 0.3.6

### Patch Changes

- Updated dependencies [[`206612c`](https://github.com/Blobscan/blobscan/commit/206612c839226972dcac39903e2f327a3207c456), [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089), [`3828885`](https://github.com/Blobscan/blobscan/commit/38288856af47de5573b64feeb82c7c9e05b91339), [`4ebf184`](https://github.com/Blobscan/blobscan/commit/4ebf184cbb928a510a0ec201869a9413787a0036), [`b2d1e16`](https://github.com/Blobscan/blobscan/commit/b2d1e16456321c9ab5420114e93173cdaf27d938), [`aeaae7f`](https://github.com/Blobscan/blobscan/commit/aeaae7fdfe1dc800955643fe651cd264a6676b6c), [`7bd5980`](https://github.com/Blobscan/blobscan/commit/7bd59806fe299de53c3476103a54f7c528eb3089)]:
  - @blobscan/api@0.7.0

## 0.3.5

### Patch Changes

- Updated dependencies [[`37539a6`](https://github.com/Blobscan/blobscan/commit/37539a6881e1cffe2cd3e7ef6f1686e6d6f39bd7)]:
  - @blobscan/api@0.6.0

## 0.3.4

### Patch Changes

- Updated dependencies [[`cafdf6f`](https://github.com/Blobscan/blobscan/commit/cafdf6f5421f50ae0b88ea2563933f14e3db9d76)]:
  - @blobscan/logger@0.0.6
  - @blobscan/api@0.5.1
  - @blobscan/open-telemetry@0.0.6
  - @blobscan/stats-syncer@0.1.5

## 0.3.3

### Patch Changes

- Updated dependencies [[`a86de7e`](https://github.com/Blobscan/blobscan/commit/a86de7e6a242a7fda0b59a4f214a74a6fdf20167)]:
  - @blobscan/api@0.5.0
  - @blobscan/stats-syncer@0.1.4

## 0.3.2

### Patch Changes

- Updated dependencies [[`04bfb3c`](https://github.com/Blobscan/blobscan/commit/04bfb3cc78ce76f5e08cca1063f33bd6714b7096)]:
  - @blobscan/logger@0.0.5
  - @blobscan/api@0.4.2
  - @blobscan/open-telemetry@0.0.5
  - @blobscan/stats-syncer@0.1.3

## 0.3.1

### Patch Changes

- [#312](https://github.com/Blobscan/blobscan/pull/312) [`93ee664`](https://github.com/Blobscan/blobscan/commit/93ee664f948b400025261fd0e3afda26006583e7) Thanks [@0xGabi](https://github.com/0xGabi)! - Allowed logs on production environment

## 0.3.0

### Minor Changes

- [#309](https://github.com/Blobscan/blobscan/pull/309) [`20de8e0`](https://github.com/Blobscan/blobscan/commit/20de8e013b2703b98436f773f4ced24ed7200dea) Thanks [@0xGabi](https://github.com/0xGabi)! - Updated the order in which we initialize the api handlers

## 0.2.0

### Minor Changes

- [#277](https://github.com/Blobscan/blobscan/pull/277) [`39fb917`](https://github.com/Blobscan/blobscan/commit/39fb917444f2751ddbd1f571fdcd6f66919c078d) Thanks [@0xGabi](https://github.com/0xGabi)! - Included filter per rollup for blobs and transactions

### Patch Changes

- [#298](https://github.com/Blobscan/blobscan/pull/298) [`3c09b5b`](https://github.com/Blobscan/blobscan/commit/3c09b5bf8ea854f30a6675b022a87b1a04960bf6) Thanks [@0xGabi](https://github.com/0xGabi)! - Deprecated goerli network

- Updated dependencies [[`39fb917`](https://github.com/Blobscan/blobscan/commit/39fb917444f2751ddbd1f571fdcd6f66919c078d), [`3c09b5b`](https://github.com/Blobscan/blobscan/commit/3c09b5bf8ea854f30a6675b022a87b1a04960bf6)]:
  - @blobscan/api@0.4.0
  - @blobscan/zod@0.0.4
  - @blobscan/logger@0.0.4
  - @blobscan/open-telemetry@0.0.4
  - @blobscan/stats-syncer@0.1.2

## 0.1.3

### Patch Changes

- [#295](https://github.com/Blobscan/blobscan/pull/295) [`b307c59`](https://github.com/Blobscan/blobscan/commit/b307c59cace1858634b0bf54099338429c69ce63) Thanks [@0xGabi](https://github.com/0xGabi)! - Split getByBlockId schema to handle openapi parse restrictions

- Updated dependencies [[`14c0ed0`](https://github.com/Blobscan/blobscan/commit/14c0ed06ad543239138fc5c14f753a1cf2175032), [`1f40a4b`](https://github.com/Blobscan/blobscan/commit/1f40a4b7dbe73a947c3325588069bbbd50b334da), [`56ebc7d`](https://github.com/Blobscan/blobscan/commit/56ebc7d0fa44ef5abdea4df4ab31fe697bcfde21), [`b307c59`](https://github.com/Blobscan/blobscan/commit/b307c59cace1858634b0bf54099338429c69ce63), [`3a9c304`](https://github.com/Blobscan/blobscan/commit/3a9c3045b35dd3efef29caa75b87cbf5549f7ee2)]:
  - @blobscan/api@0.3.0

## 0.1.2

### Patch Changes

- [#279](https://github.com/Blobscan/blobscan/pull/279) [`a39efaf`](https://github.com/Blobscan/blobscan/commit/a39efafec2732d0ceced9f97fc0d538cf7b0c922) Thanks [@PJColombo](https://github.com/PJColombo)! - Adjusted stats syncer to default to the network's Dencun fork slot when no specific fork slot is provided.

- Updated dependencies [[`7e221cd`](https://github.com/Blobscan/blobscan/commit/7e221cd1226be84418658e3d6309dc0e396f671e), [`a39efaf`](https://github.com/Blobscan/blobscan/commit/a39efafec2732d0ceced9f97fc0d538cf7b0c922)]:
  - @blobscan/stats-syncer@0.1.1
  - @blobscan/zod@0.0.3
  - @blobscan/api@0.2.1
  - @blobscan/logger@0.0.3
  - @blobscan/open-telemetry@0.0.3

## 0.1.1

### Patch Changes

- Updated dependencies [[`e4bced8`](https://github.com/Blobscan/blobscan/commit/e4bced8334239c71f59f04c0a487e2a71bca7369)]:
  - @blobscan/api@0.2.0

## 0.1.0

### Minor Changes

- [#254](https://github.com/Blobscan/blobscan/pull/254) [`cc1b68c`](https://github.com/Blobscan/blobscan/commit/cc1b68c190a6ccd000b823e52253bebe3af8e243) Thanks [@0xGabi](https://github.com/0xGabi)! - Added the following API changes:

  - Allowed to retrieve blocks by id (hash, slot, number)
  - Allowed to retrieve blobs by id (hash, commitment)
  - Added new procedure to retrieve full entities for blocks and transactions
  - Added support for OpenAPI retrieval procedures for blobs, transactions, and blocks
  - Allowed to configure OpenAPI document baseUrl

- [#252](https://github.com/Blobscan/blobscan/pull/252) [`3a0fe0f`](https://github.com/Blobscan/blobscan/commit/3a0fe0f46590fd3d2cc52be67491555af9eb97f4) Thanks [@PJColombo](https://github.com/PJColombo)! - Set up stats syncer

### Patch Changes

- [#247](https://github.com/Blobscan/blobscan/pull/247) [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73) Thanks [@0xGabi](https://github.com/0xGabi)! - Set up changeset

- Updated dependencies [[`a42cd8c`](https://github.com/Blobscan/blobscan/commit/a42cd8c28ffc12c894577ca65ce5b51c00a970f7), [`02f5bb8`](https://github.com/Blobscan/blobscan/commit/02f5bb867ed991438950bce83fd0a41c56580679), [`0d0304e`](https://github.com/Blobscan/blobscan/commit/0d0304e3f9f01e3c5fed09c1952fb4c549fab1ea), [`c90dc34`](https://github.com/Blobscan/blobscan/commit/c90dc3486301b777e5c7612c8e59407db77fe682), [`71887f8`](https://github.com/Blobscan/blobscan/commit/71887f8dc09b45b0cb0748c0d6e8ddce2662f34d), [`2bce443`](https://github.com/Blobscan/blobscan/commit/2bce443401b1875df40298ebd957f86a92539397), [`2fb02b0`](https://github.com/Blobscan/blobscan/commit/2fb02b0268e1fcafc10abefb079d822845392d73), [`cc1b68c`](https://github.com/Blobscan/blobscan/commit/cc1b68c190a6ccd000b823e52253bebe3af8e243), [`4f26fe3`](https://github.com/Blobscan/blobscan/commit/4f26fe3bbe4a672681894294b51d4bc2359d965c), [`cfd7937`](https://github.com/Blobscan/blobscan/commit/cfd79374506bc9bb3420e6b0216642cead75f4e3), [`534545c`](https://github.com/Blobscan/blobscan/commit/534545c321e716d24f2d73d89660271610189a8a)]:
  - @blobscan/stats-syncer@0.1.0
  - @blobscan/api@0.1.0
  - @blobscan/logger@0.0.2
  - @blobscan/open-telemetry@0.0.2
  - @blobscan/zod@0.0.2
