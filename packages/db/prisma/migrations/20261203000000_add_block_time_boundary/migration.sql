-- Add the block time boundaries. Each row is the last block before a boundary
-- time. The indexer sends one for each full UTC hour and for each fork
-- activation time. It sends it when it processes the first block at or after
-- that time.
-- After a reorg, the indexer sends the boundary again, and the new row
-- replaces the old one. Dagster uses them to count the blocks of an hour, with
-- or without blobs, for the blob space metrics.
--
-- There are no foreign keys to the block table, because the block table has
-- only the blocks with blobs.

-- CreateTable
CREATE TABLE "block_time_boundary" (
    "boundary_time" TIMESTAMP(3) NOT NULL,
    "block_number" INTEGER NOT NULL,
    "block_hash" TEXT NOT NULL,
    "block_timestamp" TIMESTAMP(3) NOT NULL,
    "inserted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "block_time_boundary_pkey" PRIMARY KEY ("boundary_time")
);
