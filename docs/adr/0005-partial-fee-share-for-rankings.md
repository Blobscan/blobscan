# Use a partial fee share in rankings when the network total fee is NULL

When the network total fee of a rolling window is NULL, `rankings.get` calculates each fee share from the sum of the total fees of the entities that have a total fee. In a rollup ranking, these entities are the rollups and the senders with no rollup label as one group. In a sender address ranking, they are all the sender addresses. The response then has `isSharePartial: true`. An entity with no total fee has no share and no rank.

ADR 0002 makes the network total fee NULL when one or more transactions of the window have no execution fee data. One entity with missing data then removes the fee share of all the other entities, although each of them has a complete total fee. A fee ranking with no share for all its rows is not useful during the backfill of the execution fees.

This is a limited exception to ADR 0002, which rejected a partial value that each client must check. The exception is acceptable for these reasons:

- The share is a ratio that the API calculates for one response. It is not a stored sum, and no chart or rollup reads it.
- Each total fee in the ratio is complete. The API does not add a partial execution fee to a blob fee.
- The flag is in the same response as the shares, and the web app shows which total a share uses.

ADR 0002 stays in force for the metrics tables and for the totals in the response: `totals` and `other` have a NULL total fee when the data is not complete.

The denominator of a sender address ranking does not use the group of the senders with no rollup label. One sender with no execution fee data makes the total fee of that group NULL, and the share of a sender could then be more than 1.

Consequence: a partial share is larger than the true share, because the denominator does not include the entities with no total fee. A client that shows a fee share must read `isSharePartial`.
