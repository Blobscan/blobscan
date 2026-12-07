---
"@blobscan/web": minor
---

Changed the stats page to show its metrics in tabs: Blobs, Blob Usage, Blob Space, Transactions, Fees and, on mainnet, ETH Price. The overview shows the all-time cards of the network and compact charts, with no filters. Each tab has a "Full View" link to a section page at `/stats/<section>`. A section page has a control bar with the time frame, the granularity, the category and the rollups. Its cards show the totals of the selected time frame and filters, and its charts are full size. Cards and charts that the filters do not change have a "Network-wide" mark. The Blobs chart has a selector for the number of blobs, the blob size and the blob gas used. The single chart pages are removed, and their old URLs redirect to the section pages.
