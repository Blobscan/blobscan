---
"@blobscan/web": minor
---

Show the transactions of a blob in a table, in a card under the blob details.

- The blob page gets the blob and its first 10 transactions from `getByBlobIdV2`. A blob in more than one transaction shows its transactions in the table (rollup icon, transaction hash, block, age and position), with 10 rows in each page.
- The card has the cursor pagination of the other tables in its header, and gets the other pages from `getTransactionsByBlobId`. The page is in the URL (`cursor`, `page` and `ps`), as in the other tables, so that a link can open it. Only a blob with more than one page sends a separate `count=true` request for the total.
- The details show the newest transaction of the blob (block, transaction, timestamp, category and position), also when the blob is in more than one transaction.
