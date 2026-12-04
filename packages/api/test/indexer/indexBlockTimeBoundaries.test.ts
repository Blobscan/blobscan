import { TRPCError } from "@trpc/server";
import { beforeAll, describe, expect, it } from "vitest";

import type { TRPCContext } from "../../src";
import type { IndexBlockTimeBoundariesInput } from "../../src/routers/indexer/indexBlockTimeBoundaries";
import { createTestContext, unauthorizedRPCCallTest } from "../helpers";
import type { IndexerCaller } from "./caller";
import { createIndexerCaller } from "./caller";

// 2025-02-05T16:00:00Z
const HOUR = 1738771200;
// The activation time of Pectra on mainnet: 2025-05-07T10:05:11Z
const PECTRA_ACTIVATION = 1746612311;

function buildBoundary(
  boundaryTime: number,
  blockNumber = 21_780_000
): IndexBlockTimeBoundariesInput["boundaries"][number] {
  return {
    boundaryTime,
    blockNumber,
    blockHash: `0x${blockNumber.toString(16).padStart(64, "0")}`,
    blockTimestamp: boundaryTime - 1,
    nextBlockHash: `0x${(blockNumber + 1).toString(16).padStart(64, "0")}`,
    nextBlockTimestamp: boundaryTime + 11,
  };
}

describe("indexBlockTimeBoundaries", () => {
  let nonAuthorizedCaller: IndexerCaller;
  let authorizedCaller: IndexerCaller;
  let authorizedCtx: TRPCContext;

  beforeAll(async () => {
    const ctx = await createTestContext();

    authorizedCtx = await createTestContext({ apiClient: "indexer" });

    nonAuthorizedCaller = createIndexerCaller(ctx);
    authorizedCaller = createIndexerCaller(authorizedCtx);
  });

  describe("when authorized", () => {
    describe("when the boundaries are valid", () => {
      it("should store the boundaries of full hours and fork activations", async () => {
        await authorizedCaller.indexBlockTimeBoundaries({
          boundaries: [
            buildBoundary(HOUR),
            buildBoundary(HOUR + 3600, 21_780_300),
            buildBoundary(PECTRA_ACTIVATION, 22_431_084),
          ],
        });

        const boundaries =
          await authorizedCtx.prisma.blockTimeBoundary.findMany({
            orderBy: { boundaryTime: "asc" },
          });

        expect(
          boundaries.map(
            ({
              boundaryTime,
              blockNumber,
              blockHash,
              blockTimestamp,
              nextBlockHash,
              nextBlockTimestamp,
            }) => ({
              boundaryTime: boundaryTime.toISOString(),
              blockNumber,
              blockHash,
              blockTimestamp: blockTimestamp.toISOString(),
              nextBlockHash,
              nextBlockTimestamp: nextBlockTimestamp.toISOString(),
            })
          )
        ).toEqual([
          {
            boundaryTime: "2025-02-05T16:00:00.000Z",
            blockNumber: 21_780_000,
            blockHash: buildBoundary(HOUR).blockHash,
            blockTimestamp: "2025-02-05T15:59:59.000Z",
            nextBlockHash: buildBoundary(HOUR).nextBlockHash,
            nextBlockTimestamp: "2025-02-05T16:00:11.000Z",
          },
          {
            boundaryTime: "2025-02-05T17:00:00.000Z",
            blockNumber: 21_780_300,
            blockHash: buildBoundary(HOUR + 3600, 21_780_300).blockHash,
            blockTimestamp: "2025-02-05T16:59:59.000Z",
            nextBlockHash: buildBoundary(HOUR + 3600, 21_780_300).nextBlockHash,
            nextBlockTimestamp: "2025-02-05T17:00:11.000Z",
          },
          {
            boundaryTime: "2025-05-07T10:05:11.000Z",
            blockNumber: 22_431_084,
            blockHash: buildBoundary(PECTRA_ACTIVATION, 22_431_084).blockHash,
            blockTimestamp: "2025-05-07T10:05:10.000Z",
            nextBlockHash: buildBoundary(PECTRA_ACTIVATION, 22_431_084)
              .nextBlockHash,
            nextBlockTimestamp: "2025-05-07T10:05:22.000Z",
          },
        ]);
      });

      it("should replace a boundary that is sent again", async () => {
        await authorizedCaller.indexBlockTimeBoundaries({
          boundaries: [buildBoundary(HOUR)],
        });

        await authorizedCaller.indexBlockTimeBoundaries({
          boundaries: [buildBoundary(HOUR, 21_779_999)],
        });

        const boundaries =
          await authorizedCtx.prisma.blockTimeBoundary.findMany();

        expect(boundaries).toHaveLength(1);
        expect(boundaries[0]?.blockNumber).toBe(21_779_999);
        expect(boundaries[0]?.blockHash).toBe(
          buildBoundary(HOUR, 21_779_999).blockHash
        );
      });
    });

    describe("when the boundaries are not valid", () => {
      it("should fail when the boundary time is not a full hour or a fork activation time", async () => {
        await expect(
          authorizedCaller.indexBlockTimeBoundaries({
            boundaries: [buildBoundary(HOUR + 60)],
          })
        ).rejects.toThrow(
          new TRPCError({
            code: "BAD_REQUEST",
            message: `Boundary time ${
              HOUR + 60
            } is not a full hour or a fork activation time`,
          })
        );
      });

      it("should fail when the block is not before the boundary time", async () => {
        await expect(
          authorizedCaller.indexBlockTimeBoundaries({
            boundaries: [{ ...buildBoundary(HOUR), blockTimestamp: HOUR }],
          })
        ).rejects.toThrow(
          new TRPCError({
            code: "BAD_REQUEST",
            message: `Block ${
              buildBoundary(HOUR).blockHash
            } is not before boundary time ${HOUR}`,
          })
        );
      });

      it("should fail when the next block is before the boundary time", async () => {
        await expect(
          authorizedCaller.indexBlockTimeBoundaries({
            boundaries: [
              { ...buildBoundary(HOUR), nextBlockTimestamp: HOUR - 1 },
            ],
          })
        ).rejects.toThrow(
          new TRPCError({
            code: "BAD_REQUEST",
            message: `Next block ${
              buildBoundary(HOUR).nextBlockHash
            } is before boundary time ${HOUR}`,
          })
        );
      });

      it("should store no boundary when one boundary is not valid", async () => {
        await expect(
          authorizedCaller.indexBlockTimeBoundaries({
            boundaries: [buildBoundary(HOUR), buildBoundary(HOUR + 60)],
          })
        ).rejects.toThrow();

        await expect(
          authorizedCtx.prisma.blockTimeBoundary.count()
        ).resolves.toBe(0);
      });
    });
  });

  unauthorizedRPCCallTest(() =>
    nonAuthorizedCaller.indexBlockTimeBoundaries({
      boundaries: [buildBoundary(HOUR)],
    })
  );
});
