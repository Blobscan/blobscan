---
"@blobscan/web": patch
---

Removed the category and rollup filter from the stats chart pages where it does not change the chart: the Blocks pages, the Blob Gas Price page, the Gas Saved page and the Addresses pages, but not the Active Senders page. Also removed it from the Blob Gas Used page, where the breakdown is the same as on the Blobs page. These pages now ignore a filter of the URL.
