-- Add the block time boundaries. Each row is the last block before a boundary
-- time, and the first block at or after it. The indexer sends one for each
-- full UTC hour and for each fork activation time. Dagster uses them to count
-- the blocks of an hour, with or without blobs, for the blob space metrics.
--
-- There are no foreign keys to the block table, because the block table has
-- only the blocks with blobs.

-- CreateTable
CREATE TABLE "block_time_boundary" (
    "boundary_time" TIMESTAMP(3) NOT NULL,
    "block_number" INTEGER NOT NULL,
    "block_hash" TEXT NOT NULL,
    "block_timestamp" TIMESTAMP(3) NOT NULL,
    "next_block_hash" TEXT NOT NULL,
    "next_block_timestamp" TIMESTAMP(3) NOT NULL,
    "inserted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "block_time_boundary_pkey" PRIMARY KEY ("boundary_time")
);

-- CreateIndex
CREATE INDEX "block_time_boundary_block_hash_idx" ON "block_time_boundary"("block_hash");

-- CreateIndex
CREATE INDEX "block_time_boundary_next_block_hash_idx" ON "block_time_boundary"("next_block_hash");
