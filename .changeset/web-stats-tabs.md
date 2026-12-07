---
"@blobscan/web": minor
---

Changed the stats page to show its metrics in tabs: Blobs, Blob Usage, Blob Space, Transactions, Gas, Fees and, on mainnet, ETH Price. The selected tab is in `?tab=`, and `/stats` opens with `?tab=blobs`. The overview shows the all-time cards of the network and compact charts, with no filters. Each chart has a "Full View" link to its detail page at `/stats/<chart>`, for example `/stats/total-blob-usage-size`. A detail page has a control bar with the time frame, the granularity, the category and the rollups. It shows the chart and its cards. The cards show the totals of the selected time frame and filters. Cards that the filters do not change have a "Network-wide" badge. The Blobs chart has a selector for the number of blobs and the blob size. The blob usage, blob space, gas price and ETH price cards show their values on bars. The single chart pages moved from `/stat/<name>` to `/stats/<name>`. The old URLs redirect to the new pages.
