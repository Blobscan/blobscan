---
"@blobscan/web": patch
---

Fixed the filters of the stats chart pages (`/stats/<chart>`). Apply did not change the URL. On a route with a dynamic segment that has the name of a URL param, an update of the URL removed the segment. The `page` segment of `/stats/[page]` has the same name as the `page` param of the pagination.
