---
"@blobscan/db": patch
---

Added an index on `blob_data_storage_reference.data_reference`, so looking up a blob by its IPFS CID, Google path or WeaveVM hash no longer scans the whole table
