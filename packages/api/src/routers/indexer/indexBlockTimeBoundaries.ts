import { TRPCError } from "@trpc/server";

import { blockHashSchema } from "@blobscan/db/prisma/zod-utils";
import { z } from "@blobscan/zod";

import { createAuthedProcedure } from "../../procedures";
import { INDEXER_PATH } from "./helpers";
import { getBoundaryError } from "./indexBlockTimeBoundaries.utils";

// The timestamps are Unix times in seconds, as in indexData.
const rawBlockTimeBoundarySchema = z.object({
  boundaryTime: z.coerce.number().int().nonnegative(),
  blockNumber: z.coerce.number().int().nonnegative(),
  blockHash: blockHashSchema,
  blockTimestamp: z.coerce.number().int().nonnegative(),
});

export const inputSchema = z.object({
  boundaries: z.array(rawBlockTimeBoundarySchema).nonempty(),
});

export type RawBlockTimeBoundary = z.infer<typeof rawBlockTimeBoundarySchema>;

export type IndexBlockTimeBoundariesInput = z.input<typeof inputSchema>;

export const indexBlockTimeBoundaries = createAuthedProcedure("indexer")
  .meta({
    openapi: {
      method: "PUT",
      path: `${INDEXER_PATH}/block-time-boundaries`,
      tags: ["indexer"],
      summary: "indexes the last block before each boundary time.",
      protect: true,
    },
  })
  .input(inputSchema)
  .output(z.void())
  .mutation(async ({ ctx: { chain, prisma }, input: { boundaries } }) => {
    for (const boundary of boundaries) {
      const error = getBoundaryError(boundary, chain);

      if (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error });
      }
    }

    const now = new Date();

    // A boundary that is sent again replaces the old one. After a reorg, the
    // indexer sends the boundaries of the new blocks again, so the reorg
    // handler does not delete boundaries.
    await prisma.$transaction(
      boundaries.map((boundary) => {
        const data = {
          blockNumber: boundary.blockNumber,
          blockHash: boundary.blockHash,
          blockTimestamp: new Date(boundary.blockTimestamp * 1000),
        };

        return prisma.blockTimeBoundary.upsert({
          where: { boundaryTime: new Date(boundary.boundaryTime * 1000) },
          create: {
            boundaryTime: new Date(boundary.boundaryTime * 1000),
            ...data,
            insertedAt: now,
            updatedAt: now,
          },
          update: { ...data, updatedAt: now },
        });
      })
    );
  });
