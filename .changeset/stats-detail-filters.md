---
"@blobscan/web": patch
---

Fixed the filters of the stats chart pages (`/stats/<chart>`). Apply did not change the URL, and the page did not read the filters in the URL. The `page` segment of the route had the same name as the `page` param of the pagination.
