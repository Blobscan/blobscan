-- "blobs_on_transactions_blob_order_idx" starts with `blob_hash`, so it can do
-- the work of this index.
--
-- CONCURRENTLY cannot run in a transaction, so this file has only this
-- statement.
DROP INDEX CONCURRENTLY IF EXISTS "blobs_on_transactions_blob_hash_idx";
