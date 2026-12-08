# @blobscan/chains

## 0.7.0

### Minor Changes

- [#1216](https://github.com/Blobscan/blobscan/pull/1216) [`5e10d5d`](https://github.com/Blobscan/blobscan/commit/5e10d5dd013666f82b5b2cd5d5c5c4a71f763dd2) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add Chiado, Gnosis's testnet (chain id 10200), with Gnosis's blob parameters. `NETWORK_NAME=chiado` was accepted by the environment validation, but the chain was not defined, so the API and the web app could not start with it. The web app links Chiado's Blockscout and beacon explorers

## 0.6.1

### Patch Changes

- [#1213](https://github.com/Blobscan/blobscan/pull/1213) [`6e4f17c`](https://github.com/Blobscan/blobscan/commit/6e4f17cf830499745ab0cd66601240131418f17a) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Gnosis uses its own blob parameters: a 1 gwei minimum blob base fee, an update fraction of 1,112,826, and 1 target and 2 max blobs per block. Gnosis blob gas prices were computed with Ethereum mainnet's (1 wei minimum, 3 and 6 blobs, later 6 and 9), so blob fees were understated, and the blob space metrics used the wrong target and limit. Chains can now override the blob parameters of a fork. Gnosis blocks indexed before this release keep their stored blob gas price until it is recomputed

## 0.6.0

### Minor Changes

- [#1078](https://github.com/Blobscan/blobscan/pull/1078) [`4c6d710`](https://github.com/Blobscan/blobscan/commit/4c6d7107e62a738467af716c342d1d0e1300291a) Thanks [@PJColombo](https://github.com/PJColombo)! - Added `secondsPerSlot` and `getSlotTimestamp()` to `Chain`. Gnosis uses 5 seconds for each slot, and the other chains use 12 seconds.

  Corrected the fork activation data that did not agree with the slot clock: the Sepolia BPO2 activation slot (8,822,784), the mainnet Dencun activation date, and the Hoodi Dencun activation date.

## 0.5.0

### Minor Changes

- [#996](https://github.com/Blobscan/blobscan/pull/996) [`2f38f03`](https://github.com/Blobscan/blobscan/commit/2f38f0347a86c330338f9f5cd00100dd09445901) Thanks [@PJColombo](https://github.com/PJColombo)! - Add an `epoch` field to blocks

  Track the consensus-layer epoch for each block. The indexer derives the
  epoch from the block slot (`floor(slot / slotsPerEpoch)`, via the new
  `Chain.getEpochBySlot` helper) and stores it on the block row, the block
  API responses now return it, and the block details page displays it. The
  column is nullable for now so existing rows can be backfilled in a
  follow-up before it's made non-nullable; until then the web falls back to
  deriving the epoch from the slot.

## 0.4.1

### Patch Changes

- [#932](https://github.com/Blobscan/blobscan/pull/932) [`225a37e`](https://github.com/Blobscan/blobscan/commit/225a37e82a2188cf4a98be1120800a131bf91935) Thanks [@PJColombo](https://github.com/PJColombo)! - Fixed mainnet bpo1 activation date

## 0.4.0

### Minor Changes

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Added support for fusaka upgrade

- [#913](https://github.com/Blobscan/blobscan/pull/913) [`6a40ea2`](https://github.com/Blobscan/blobscan/commit/6a40ea282f9e55ff54a4e17b8ab19491b79c44b9) Thanks [@PJColombo](https://github.com/PJColombo)! - Added fusaka upgrade support

### Patch Changes

- [#915](https://github.com/Blobscan/blobscan/pull/915) [`ee9f18d`](https://github.com/Blobscan/blobscan/commit/ee9f18d7451c9cf58f581aceea6687eba814df33) Thanks [@PJColombo](https://github.com/PJColombo)! - Renamed `network-blob-config` package to `chains

## 0.3.0

### Minor Changes

- [#823](https://github.com/Blobscan/blobscan/pull/823) [`a550799`](https://github.com/Blobscan/blobscan/commit/a550799462d4d657ef6e1f50155c3efe55e39759) Thanks [@PabloCastellano](https://github.com/PabloCastellano)! - Add Hoodi testnet support

## 0.2.0

### Minor Changes

- [#798](https://github.com/Blobscan/blobscan/pull/798) [`9a78399`](https://github.com/Blobscan/blobscan/commit/9a783998bac9c6e9f929a89f0e685b8745edd3ac) Thanks [@PJColombo](https://github.com/PJColombo)! - Added Pectra's blob base fee update fraction constant
