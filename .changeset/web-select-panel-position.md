---
"@blobscan/web": minor
---

Changed the options panel of the selects to stay in the window.

- The panel opens above the select when there is not sufficient space below it. Before, the panel of a select at the bottom of the window, for example the page size select and the "View as" select of a blob, went past the bottom of the window. The page cannot scroll while the panel is open, so the user could not see all the options.
- When there is not sufficient space on either side, the panel height is limited to the larger space, with a minimum of one option row.
- The panel ends at the right edge of the select when it does not fit on the right.
- The panel finds its position again when its options change, for example during a search, and when the window changes size.
