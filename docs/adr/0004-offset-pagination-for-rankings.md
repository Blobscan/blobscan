# Use offset pagination for rankings

Use offset pagination with page numbers (`p` and `ps`) for the ranking lists of rollups and sender addresses. Do not use the cursor pagination that ADR 0001 sets for the block, blob, and transaction lists.

A position in a ranking is a number, so a page maps directly to a range of positions and a jump to a page is meaningful. A ranking is small and bounded: it contains only the entities that were active in the rolling window. Its order comes from a sum that changes when the aggregates refresh, so a cursor that encodes a sum does not give a stable position.

ADR 0001 stays in force for the explorer lists. Its scope does not include rankings.
