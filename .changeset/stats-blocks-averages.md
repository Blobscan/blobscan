---
"@blobscan/web": minor
---

Added the Avg. Blobs per Block and the Avg. Blob Txs per Block metric cards and charts to the Blocks tab of the stats page. The blobs average counts all the blocks, with or without blobs. Its range bar goes from 0 to the maximum number of blobs that a block allows. The blob transactions average counts only the blocks that contain blobs. Its range bar goes from 1 to the same maximum. On the detail pages, the two bars have markers for the lowest and the highest averages of one period of the time frame.

The Blocks chart now shows stacked bars: the blocks that contain blobs and the blocks with no blobs. The Total Blocks card of the tab now shows all the blocks, with a distribution bar of the blocks with blobs and without blobs. When the stats do not have the number of all the blocks, the card shows only the blocks with blobs. The Avg. Blobs per Block chart has a target line: the number of blobs in a block that the protocol targets, which each fork changes. The chart also marks the fork activations of its periods.
