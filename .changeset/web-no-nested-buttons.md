---
"@blobscan/web": patch
---

Removed nested buttons from the sidebar menu, the expandable table rows and the blob transaction card. `Rotable` now only rotates its content and does not render a button. The click handler is now on the real button. This stops the React `validateDOMNesting` warning on all pages.
