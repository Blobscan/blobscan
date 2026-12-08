---
"@blobscan/api": patch
---

`GET /blobs/{id}` counts the transactions of a blob as all its rows minus the rows in forked blocks, without joining each row's block. For a blob in hundreds of thousands of transactions the count takes seconds instead of most of a minute
