---
"@blobscan/api": minor
---

Added the rankings endpoint (`/rankings/{entity}`). It returns the rollups or the sender addresses in the order of a metric (blobs, blob transactions, total fee or blob usage size), for a rolling window of 24 hours, 7 days or 30 days. Each row has its rank, its rank in the previous window, its share of the network total, and the values of the metric through the window.
