---
"@blobscan/chains": patch
"@blobscan/dagster": patch
---

Gnosis uses its own blob parameters: a 1 gwei minimum blob base fee, an update fraction of 1,112,826, and 1 target and 2 max blobs per block. Gnosis blob gas prices were computed with Ethereum mainnet's (1 wei minimum, 3 and 6 blobs, later 6 and 9), so blob fees were understated, and the blob space metrics used the wrong target and limit. A chain can now override the default blob parameters of its forks. Gnosis blocks indexed before this release keep their stored blob gas price until it is recomputed.
