---
"@blobscan/web": minor
---

Added the unique blobs to the Blobs chart of the stats: the chart metric selector has a `Unique blobs` option, which shows the distinct blobs that first appear in each period. On the Blobs chart page, the Total Unique Blobs card now has a range bar from the period with the lowest number to the period with the highest number, with a dot at the average of one period. Without a filter, the card and the bar count each blob one time. With a category or rollup filter, a blob that first appears in two selected categories or rollups is counted in each of them, and a period where the selection has no blobs has zero.
