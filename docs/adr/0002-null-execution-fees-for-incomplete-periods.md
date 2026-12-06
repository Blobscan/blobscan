# Use NULL execution fees for incomplete metrics rows

The metrics tables store the execution base fee and the priority fee of the blob transactions in `total_execution_base_fee`, `total_priority_fee`, `total_execution_base_fee_usd`, and `total_priority_fee_usd`. These fees need execution fee data: the gas used and the effective gas price of each transaction, and the base fee per gas of its block (see `GLOSSARY.md`). Older rows do not have this data until the transaction backfill runs. New rows do not have it when the indexer does not send it.

A metrics row (one period and one dimension) gets NULL in the four execution fee columns when one or more of its transactions have no execution fee data. Dagster does not write a partial sum. An hour without blob transactions has no transaction with missing data, so its execution fees are 0, not NULL. The rollups (day, week, month, year) and the all-time row follow the same rule: when one or more source rows are NULL, the result is NULL. The Dagster rollup and dimension checks add these columns with the same rule.

The reason is that the clients put the execution fees next to the blob fee, which is always complete. A partial execution fee next to a complete blob fee gives a total fee that is too low and a blob fee share that is too high, with no sign that the values are wrong. A NULL value shows as a gap in a chart and as "not available" on a card. A gap is correct. A wrong number is not.

The USD columns also follow the price rule of the other USD fees: a transaction with no ETH/USD price for the minute of its block adds nothing to the USD total. Because of this, a USD execution fee can be NULL when the wei value is not NULL. A USD execution fee is never a sum over transactions with missing execution fee data.

We did not use a separate count of the transactions with complete execution fee data. That count would let clients see a partial sum, but every client would then have to check it, and the charts would show partial sums when a client does not.

Consequence: a period stays NULL until all of its transactions have execution fee data. Before the release, run the transaction backfill, and then backfill all the `hourly_metrics` partitions. The late-data sensor looks back only 30 days, so it does not aggregate the older hours again. One transaction without execution fee data in a period makes the execution fees of that period, and of all the periods and the all-time row that include it, NULL.
