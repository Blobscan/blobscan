---
"@blobscan/web": patch
---

Fixed a crash when you apply the filters on a stats detail page. The route param of the page was named `page`, the same as the pagination param that the filters remove.
