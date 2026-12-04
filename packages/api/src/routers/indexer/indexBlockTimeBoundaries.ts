import { TRPCError } from "@trpc/server";

import type { Chain } from "@blobscan/chains";
import { blockHashSchema } from "@blobscan/db/prisma/zod-utils";
import { z } from "@blobscan/zod";

import { createAuthedProcedure } from "../../procedures";
import { INDEXER_PATH } from "./helpers";

const SECONDS_PER_HOUR = 3600;

// The timestamps are Unix times in seconds, as in indexData.
const rawBlockTimeBoundarySchema = z.object({
  boundaryTime: z.coerce.number().int().nonnegative(),
  blockNumber: z.coerce.number().int().nonnegative(),
  blockHash: blockHashSchema,
  blockTimestamp: z.coerce.number().int().nonnegative(),
  nextBlockHash: blockHashSchema,
  nextBlockTimestamp: z.coerce.number().int().nonnegative(),
});

export const inputSchema = z.object({
  boundaries: z.array(rawBlockTimeBoundarySchema).nonempty(),
});

export type RawBlockTimeBoundary = z.infer<typeof rawBlockTimeBoundarySchema>;

export type IndexBlockTimeBoundariesInput = z.input<typeof inputSchema>;

/**
 * Returns the problem of a boundary, or undefined when it is valid. The
 * boundary time must be a full UTC hour or a fork activation time of the
 * chain. The block must be before the boundary time, and the next block must
 * be at or after it.
 */
export function getBoundaryError(
  boundary: RawBlockTimeBoundary,
  chain: Chain
): string | undefined {
  const { boundaryTime, blockTimestamp, nextBlockTimestamp } = boundary;
  const isFullHour = boundaryTime % SECONDS_PER_HOUR === 0;
  const isForkActivation = chain.forks.some(
    ({ activationDate }) => activationDate.getTime() === boundaryTime * 1000
  );

  if (!isFullHour && !isForkActivation) {
    return `Boundary time ${boundaryTime} is not a full hour or a fork activation time`;
  }

  if (blockTimestamp >= boundaryTime) {
    return `Block ${boundary.blockHash} is not before boundary time ${boundaryTime}`;
  }

  if (nextBlockTimestamp < boundaryTime) {
    return `Next block ${boundary.nextBlockHash} is before boundary time ${boundaryTime}`;
  }
}

export const indexBlockTimeBoundaries = createAuthedProcedure("indexer")
  .meta({
    openapi: {
      method: "PUT",
      path: `${INDEXER_PATH}/block-time-boundaries`,
      tags: ["indexer"],
      summary:
        "indexes the last block before each boundary time and the first block at or after it.",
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

    // A boundary that is sent again replaces the old one, for example after
    // a reorg.
    await prisma.$transaction(
      boundaries.map((boundary) => {
        const data = {
          blockNumber: boundary.blockNumber,
          blockHash: boundary.blockHash,
          blockTimestamp: new Date(boundary.blockTimestamp * 1000),
          nextBlockHash: boundary.nextBlockHash,
          nextBlockTimestamp: new Date(boundary.nextBlockTimestamp * 1000),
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
