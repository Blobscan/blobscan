---
"@blobscan/web": minor
---

Changed the stats page tabs and metric cards: the Blob Space tab is removed, its blocks are in a new Blocks tab, its blob space utilization is in the Blob Usage tab and its gas savings are in the Gas tab. A line has a maximum of four metric cards, the cards with a bar are first and share a line, and a card with no data shows N/A. A card abbreviates a number above one billion, for example "3.04B", shows an amount in wei or Gwei in the next larger unit when it is long, and shows the full value in a tooltip. The labels of a bar use the same unit rule.
