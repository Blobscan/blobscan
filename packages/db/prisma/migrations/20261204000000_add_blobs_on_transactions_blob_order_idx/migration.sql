-- The transactions of a blob, in the order of `GET /v2/blobs/{id}/transactions`.
-- With this index, a page is a range read that stops after the page size. The
-- old index on `blob_hash` alone made Postgres read and sort all the rows of
-- the blob for each page.
--
-- CONCURRENTLY does not lock the table for writes. It cannot run in a
-- transaction, so this file has only this statement.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "blobs_on_transactions_blob_order_idx" ON "blobs_on_transactions"("blob_hash", "block_timestamp", "tx_index", "index", "tx_hash");
