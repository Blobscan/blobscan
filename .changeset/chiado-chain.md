---
"@blobscan/chains": minor
"@blobscan/web": minor
"@blobscan/dagster": patch
---

Add Chiado, Gnosis's testnet (chain id 10200), with Gnosis's blob parameters. `NETWORK_NAME=chiado` was accepted by the environment validation, but the chain was not defined, so the API and the web app could not start with it. The web app links Chiado's Blockscout and beacon explorers
