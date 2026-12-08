---
"@blobscan/api": patch
---

`GET /blobs/{id}` counts the transactions of the blob with a separate query filtered by its hash. The relation count it used before grouped the whole `blobs_on_transactions` table and took minutes on mainnet
