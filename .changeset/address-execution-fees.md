---
"@blobscan/db": minor
"@blobscan/dagster": minor
---

Added the execution fees to the address metrics tables: `sent_total_execution_base_fee`, `sent_total_priority_fee` and their USD columns, and the same columns with the `received_` prefix. A row has NULL in these columns when one or more of its transactions have no execution fee data. After the migration, backfill the address metrics partitions in Dagster to fill the old rows.
