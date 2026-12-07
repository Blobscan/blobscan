---
"@blobscan/web": minor
---

Changed the options panel of the selects to open above the select when there is not sufficient space below it. Before, the panel of a select at the bottom of the window, for example the page size select and the "View as" select of a blob, went past the bottom of the window. The page cannot scroll while the panel is open, so the user could not see all the options. When there is not sufficient space on either side, the panel height is limited to the larger space.
