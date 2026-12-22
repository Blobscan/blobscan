-- Look up a blob by where its data is stored (an IPFS CID, a Google path, a
-- WeaveVM hash). Without an index, every such lookup reads the whole table.
--
-- CONCURRENTLY does not lock the table for writes. It cannot run in a
-- transaction, so this file has only this statement.
CREATE INDEX CONCURRENTLY IF NOT EXISTS "blob_data_storage_reference_data_reference_idx" ON "blob_data_storage_reference"("data_reference");
