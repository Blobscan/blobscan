---
"@blobscan/web": minor
---

Added fee metrics to the Fees section of the stats page. New cards show the total fees with the share of the execution base fee, the priority fee and the blob fee, the ETH burned, the average fee per transaction, and the wasted blob fees: the blob fees that paid for unused blob space, with a bar that compares them with all the blob fees. On a section page, a bar under the average fee per transaction and under the average maximum blob gas fee shows the lowest and the highest averages of one period. The fee cards show the amount in ether, with the USD amount under it. New charts show the fees of each period (execution base, priority and blob fees in stacked bars), the fees by rollup (total, execution or blob fees, with a selector), and the average execution fee and blob fee per transaction. A period with no execution fee data shows no execution fee value.
