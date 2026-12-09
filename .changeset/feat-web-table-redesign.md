---
"@blobscan/web": minor
---

Restyled the tables with small uppercase headers, tabular numbers and a row hover state. A click anywhere on a row that can open now opens it, and each row stays open until the next click. On the transactions, blocks and address transactions tables, a card with a summary of the row shows when the mouse stays on a closed row: the blob usage, the fees and the addresses for a transaction, and the blobs of each rollup and the blob count against the target and the maximum for a block. The open block row groups the blobs by transaction and shows at most 6 blobs, with a link to the block page for the rest.
