---
"@blobscan/web": patch
---

Fixed the SEO meta tags, which were not in the server HTML. Each page now has its title and its description in the server HTML, so link previews and crawlers that do not run JavaScript get them. Removed the duplicate default description tags.
