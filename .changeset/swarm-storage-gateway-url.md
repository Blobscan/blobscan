---
"@blobscan/db": minor
"@blobscan/env": minor
"@blobscan/web": minor
"@blobscan/rest-api-server": minor
---

Build the blob data URLs of Swarm references from the new `SWARM_STORAGE_GATEWAY_URL` setting instead of a hardcoded public gateway. Unset, no URL is returned for them, so set it to `https://api.gateway.ethswarm.org` to keep the previous URLs
