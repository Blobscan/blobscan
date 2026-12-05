---
"@blobscan/web": minor
---

Changed the stats page to show its metrics in tabs: Blobs, Blob Usage, Transactions, Fees, Network and, on mainnet, ETH Price. Each tab shows its metric cards, then its charts, one chart on each line. The section dropdown and the "All Stats" view are removed. A filter bar above the tabs sets the category and the rollups, and it keeps them in the URL. Cards and charts that the filters do not change have a "Network-wide" mark. The single stat pages moved from `/stat/<name>` to `/stats/<name>`, and the old URLs redirect to the new ones.
