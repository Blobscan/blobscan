---
"@blobscan/web": patch
---

Stopped crawlers from requesting blob position URLs (`?tx=&index=`). `robots.txt` blocks blob URLs that have a query, and blob links with a position use `rel="nofollow"`. The blob page also declares `/blob/<versioned hash>` as its canonical URL.
