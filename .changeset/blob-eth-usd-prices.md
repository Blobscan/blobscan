---
"@blobscan/api": patch
"@blobscan/db": minor
---

Fixed the ETH/USD prices of the transactions of a blob. The prices are matched by minute: a transaction without a price no longer shifts the prices of the later transactions, and a blob found by KZG commitment gets its prices too.

Removed `prisma.blob.findEthUsdPrices` from `@blobscan/db`. Nothing calls it now.
