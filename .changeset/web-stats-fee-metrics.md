---
"@blobscan/web": minor
---

Added fee metrics to the Fees section of the stats page. New cards show the total fees with the share of the execution base fee, the priority fee and the blob fee, the ETH burned, and the average fee per transaction. On a section page, a bar under the average maximum blob gas fee shows the lowest and the highest averages of one period. The fee cards show the amount in ether, with the USD amount under it. New charts show the fees of each period (execution base, priority and blob fees in stacked bars), the fees by rollup (total, execution or blob fees, with a selector), and the average execution fee and blob fee per transaction. A period with no execution fee data shows no execution fee value.
