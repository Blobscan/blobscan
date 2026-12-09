import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { Category, Rollup } from "@blobscan/db/prisma/enums";
import { fixtures } from "@blobscan/test";

import type { TRPCContext } from "../../src";
import { createTestContext } from "../helpers";
import { createRankingsCaller } from "./caller";
import type { RankingsCaller } from "./caller";

const BLOB_SIZE = 131072;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// The tests freeze the date at the start of this day, in UTC.
const TODAY = new Date(fixtures.systemDate);

function daysAgo(days: number) {
  return new Date(TODAY.getTime() - days * DAY_MS);
}

function hoursAgo(hours: number) {
  return new Date(TODAY.getTime() - hours * HOUR_MS);
}

// This fixture address has the Optimism rollup label.
const OPTIMISM_SENDER = "0x6887246668a3b87f54deb3b94ba47a6f63f32985";
const UNLABELLED_SENDER = "0xunlabelled-sender";
const RECEIVER_ONLY = "0xreceiver-only";

type RankingItem = Awaited<
  ReturnType<ReturnType<typeof createRankingsCaller>["get"]>
>["items"][number];

/** Returns the address of the row, or null when the row is a rollup. */
function getAddress({ entity }: RankingItem) {
  return entity.type === "address" ? entity.address : null;
}

type NetworkRow = {
  rollup: Rollup | null;
  category?: Category | null;
  periodStart: Date;
  blobs: number;
  transactions?: number;
  blobFee?: number;
  executionBaseFee?: number | null;
  priorityFee?: number | null;
  usageSize?: number;
};

function toNetworkRow({
  rollup,
  category = null,
  periodStart,
  blobs,
  transactions = blobs,
  blobFee = 0,
  executionBaseFee = 0,
  priorityFee = 0,
  usageSize = 0,
}: NetworkRow) {
  return {
    rollup,
    category,
    periodStart,
    totalBlobs: blobs,
    totalTransactions: transactions,
    totalBlobBaseFee: blobFee,
    totalExecutionBaseFee: executionBaseFee,
    totalPriorityFee: priorityFee,
    totalBlobUsageSize: usageSize,
    totalBlobSize: blobs * BLOB_SIZE,
  };
}

/**
 * Creates daily rows for the `7d` window.
 *
 * Current window: Base has 15 blobs, Arbitrum has 8 and Optimism has 3. The
 * senders with no rollup label have 4, so the network has 30.
 * Previous window: Arbitrum has 20 blobs and Optimism has 5. Base has none.
 */
async function createDailyRollupRows(ctx: TRPCContext) {
  const rows: NetworkRow[] = [
    {
      rollup: Rollup.BASE,
      periodStart: daysAgo(2),
      blobs: 10,
      transactions: 5,
      blobFee: 1000,
      executionBaseFee: 100,
      priorityFee: 10,
      usageSize: 5 * BLOB_SIZE,
    },
    {
      rollup: Rollup.BASE,
      periodStart: TODAY,
      blobs: 5,
      transactions: 2,
      blobFee: 500,
      executionBaseFee: 50,
      priorityFee: 5,
      usageSize: 4 * BLOB_SIZE,
    },
    {
      rollup: Rollup.ARBITRUM,
      periodStart: daysAgo(1),
      blobs: 8,
      blobFee: 4000,
      executionBaseFee: null,
      priorityFee: null,
    },
    {
      rollup: Rollup.OPTIMISM,
      periodStart: daysAgo(6),
      blobs: 3,
      transactions: 1,
      blobFee: 100,
      executionBaseFee: 10,
      priorityFee: 1,
    },
    { rollup: Rollup.ARBITRUM, periodStart: daysAgo(10), blobs: 20 },
    { rollup: Rollup.OPTIMISM, periodStart: daysAgo(9), blobs: 5 },
    {
      rollup: null,
      category: Category.OTHER,
      periodStart: daysAgo(1),
      blobs: 4,
      blobFee: 400,
    },
    {
      rollup: null,
      periodStart: daysAgo(1),
      blobs: 30,
      transactions: 20,
      blobFee: 6000,
      executionBaseFee: 600,
      priorityFee: 60,
    },
  ];

  await ctx.prisma.dailyMetrics.createMany({ data: rows.map(toNetworkRow) });
}

describe("rankings router", () => {
  let caller: RankingsCaller;
  let ctx: TRPCContext;

  beforeAll(async () => {
    ctx = await createTestContext();
    caller = createRankingsCaller(ctx);
  });

  beforeEach(async () => {
    await ctx.prisma.addressHourlyMetrics.deleteMany();
    await ctx.prisma.addressDailyMetrics.deleteMany();
  });

  describe("get", () => {
    describe("when the entity is rollup", () => {
      beforeEach(async () => {
        await createDailyRollupRows(ctx);
      });

      it("should order the rollups by the metric, from the largest value", async () => {
        const { items } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(
          items.map((i) => [i.rank, i.entity.rollup, i.metrics.totalBlobs])
        ).toEqual([
          [1, "base", 15],
          [2, "arbitrum", 8],
          [3, "optimism", 3],
        ]);
      });

      it("should return the share of the network total, with the senders with no rollup label in the total", async () => {
        const { items, totals, other } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(totals.totalBlobs).toBe(30);
        expect(other.totalBlobs).toBe(4);
        expect(items.map((i) => i.share)).toEqual([15 / 30, 8 / 30, 3 / 30]);
      });

      it("should not return the senders with no rollup label as a ranked entity", async () => {
        const { items, totalItems } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(totalItems).toBe(3);
        expect(items.every((i) => i.entity.type === "rollup")).toBe(true);
      });

      it("should return the rank of the previous window", async () => {
        const { items } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(
          items.map((i) => [i.entity.rollup, i.previousRank, i.isNew])
        ).toEqual([
          ["base", null, true],
          ["arbitrum", 1, false],
          ["optimism", 2, false],
        ]);
      });

      it("should return the value of each period of the window, with zeros for the periods with no row", async () => {
        const { items, window } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(window.granularity).toBe("day");
        expect(window.periodStarts).toHaveLength(8);
        expect(window.periodStarts[0]).toEqual(daysAgo(7));
        expect(window.periodStarts.at(-1)).toEqual(TODAY);
        expect(items[0]?.series).toEqual([0, 0, 0, 0, 0, 10, 0, 5]);
      });

      it("should return the blob size and the usage size", async () => {
        const { items } = await caller.get({
          entity: "rollup",
          metric: "usageSize",
          timeFrame: "7d",
        });

        expect(items[0]?.entity.rollup).toBe("base");
        expect(items[0]?.metrics.totalBlobUsageSize).toBe(
          BigInt(9 * BLOB_SIZE)
        );
        expect(items[0]?.metrics.totalBlobSize).toBe(BigInt(15 * BLOB_SIZE));
      });

      describe("when a rollup has more blobs than in the previous window", () => {
        it("should return a previous rank that is below the rank", async () => {
          await ctx.prisma.dailyMetrics.createMany({
            data: [
              { rollup: Rollup.BASE, periodStart: daysAgo(8), blobs: 1 },
            ].map(toNetworkRow),
          });

          const { items } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(items[0]).toMatchObject({
            entity: { type: "rollup", rollup: "base" },
            rank: 1,
            previousRank: 3,
            isNew: false,
          });
        });
      });

      describe("when a rollup has rows at the limits of the previous window", () => {
        it("should read the first period of the previous window", async () => {
          await ctx.prisma.dailyMetrics.createMany({
            data: [
              { rollup: Rollup.BASE, periodStart: daysAgo(14), blobs: 100 },
            ].map(toNetworkRow),
          });

          const { items } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(items[0]).toMatchObject({
            entity: { type: "rollup", rollup: "base" },
            previousRank: 1,
            isNew: false,
          });
        });

        it("should not read the period before the previous window", async () => {
          await ctx.prisma.dailyMetrics.createMany({
            data: [
              { rollup: Rollup.BASE, periodStart: daysAgo(15), blobs: 100 },
            ].map(toNetworkRow),
          });

          const { items } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(items[0]).toMatchObject({
            entity: { type: "rollup", rollup: "base" },
            previousRank: null,
            isNew: true,
          });
        });
      });

      describe("when the category is set", () => {
        it("should reject the request", async () => {
          await expect(
            caller.get({ entity: "rollup", category: "other", metric: "blobs" })
          ).rejects.toMatchObject({ code: "BAD_REQUEST" });
        });
      });

      describe("when the metric is fees", () => {
        it("should order by the total fee", async () => {
          const { items } = await caller.get({
            entity: "rollup",
            metric: "fees",
            timeFrame: "7d",
          });

          expect(
            items.map((i) => [i.rank, i.entity.rollup, i.metrics.totalFee])
          ).toEqual([
            [1, "base", BigInt(1665)],
            [2, "optimism", BigInt(111)],
            [null, "arbitrum", null],
          ]);
        });

        it("should put a rollup with no execution fee data at the end, with its blob fee", async () => {
          const { items } = await caller.get({
            entity: "rollup",
            metric: "fees",
            timeFrame: "7d",
          });
          const last = items.at(-1);

          expect(last?.entity.rollup).toBe("arbitrum");
          expect(last?.metrics.totalBlobBaseFee).toBe(BigInt(4000));
          expect(last?.metrics.totalExecutionBaseFee).toBeNull();
          expect(last?.share).toBeNull();
          expect(last?.series[6]).toBeNull();
        });

        it("should return the share of the total fee of the network", async () => {
          const { items, totals } = await caller.get({
            entity: "rollup",
            metric: "fees",
            timeFrame: "7d",
          });

          expect(totals.totalFee).toBe(BigInt(6660));
          expect(items[0]?.share).toBe(1665 / 6660);
        });
      });

      describe("when the network total fee is not available", () => {
        beforeEach(async () => {
          await ctx.prisma.dailyMetrics.updateMany({
            where: { rollup: null, category: null },
            data: { totalExecutionBaseFee: null, totalPriorityFee: null },
          });
        });

        it("should return the share of the total of the entities that have a total fee", async () => {
          const { items, isSharePartial } = await caller.get({
            entity: "rollup",
            metric: "fees",
            timeFrame: "7d",
          });

          // Base has 1665, Optimism has 111 and the senders with no rollup
          // label have 400. Arbitrum has no total fee.
          expect(isSharePartial).toBe(true);
          expect(items.map((i) => [i.entity.rollup, i.share])).toEqual([
            ["base", 1665 / 2176],
            ["optimism", 111 / 2176],
            ["arbitrum", null],
          ]);
        });

        it("should keep the shares of the other metrics as parts of the network total", async () => {
          const { items, isSharePartial } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(isSharePartial).toBe(false);
          expect(items[0]?.share).toBe(0.5);
        });

        describe("when no entity has a total fee", () => {
          beforeEach(async () => {
            await ctx.prisma.dailyMetrics.updateMany({
              data: { totalExecutionBaseFee: null, totalPriorityFee: null },
            });
          });

          it("should return a partial share flag and no shares", async () => {
            const { items, isSharePartial } = await caller.get({
              entity: "rollup",
              metric: "fees",
              timeFrame: "7d",
            });

            expect(isSharePartial).toBe(true);
            expect(items.map((i) => i.share)).toEqual([null, null, null]);
          });
        });
      });

      describe("when a page is requested", () => {
        it("should return the rows of the page and the count of all the entities", async () => {
          const { items, totalItems } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
            p: 2,
            ps: 2,
          });

          expect(totalItems).toBe(3);
          expect(items.map((i) => [i.rank, i.entity.rollup])).toEqual([
            [3, "optimism"],
          ]);
        });

        it("should return no rows and the count for a page after the last one", async () => {
          const { items, totalItems } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
            p: 5,
            ps: 2,
          });

          expect(items).toEqual([]);
          expect(totalItems).toBe(3);
        });

        it("should reject a page size above the maximum", async () => {
          await expect(
            caller.get({ entity: "rollup", metric: "blobs", ps: 51 })
          ).rejects.toThrow();
        });
      });

      describe("when two rollups have the same value", () => {
        it("should order them by name", async () => {
          await ctx.prisma.dailyMetrics.createMany({
            data: [
              { rollup: Rollup.ZORA, periodStart: daysAgo(1), blobs: 8 },
            ].map(toNetworkRow),
          });

          const { items } = await caller.get({
            entity: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(items.map((i) => [i.rank, i.entity.rollup])).toEqual([
            [1, "base"],
            [2, "arbitrum"],
            [3, "zora"],
            [4, "optimism"],
          ]);
        });
      });
    });

    describe("when the time frame is 1d", () => {
      it("should read the hourly rows of the last 24 hours and of the current hour", async () => {
        await ctx.prisma.hourlyMetrics.createMany({
          data: [
            { rollup: Rollup.BASE, periodStart: TODAY, blobs: 1 },
            { rollup: Rollup.BASE, periodStart: hoursAgo(24), blobs: 2 },
            { rollup: Rollup.BASE, periodStart: hoursAgo(25), blobs: 100 },
            { rollup: Rollup.ARBITRUM, periodStart: hoursAgo(30), blobs: 7 },
          ].map(toNetworkRow),
        });

        const { items, window } = await caller.get({
          entity: "rollup",
          metric: "blobs",
        });

        expect(window.granularity).toBe("hour");
        expect(window.periodStarts).toHaveLength(25);
        expect(items).toHaveLength(1);
        expect(items[0]?.metrics.totalBlobs).toBe(3);
        expect(items[0]?.previousRank).toBe(1);
        expect(items[0]?.series[0]).toBe(2);
        expect(items[0]?.series.at(-1)).toBe(1);
      });
    });

    describe("when the time frame is 30d", () => {
      it("should read the daily rows of the last 30 days and of the current day", async () => {
        await ctx.prisma.dailyMetrics.createMany({
          data: [
            { rollup: Rollup.BASE, periodStart: TODAY, blobs: 1 },
            { rollup: Rollup.BASE, periodStart: daysAgo(30), blobs: 2 },
            { rollup: Rollup.BASE, periodStart: daysAgo(31), blobs: 100 },
            { rollup: Rollup.ARBITRUM, periodStart: daysAgo(60), blobs: 7 },
            { rollup: Rollup.OPTIMISM, periodStart: daysAgo(61), blobs: 9 },
          ].map(toNetworkRow),
        });

        const { items, window } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "30d",
        });

        expect(window.granularity).toBe("day");
        expect(window.periodStarts).toHaveLength(31);
        expect(items).toHaveLength(1);
        expect(items[0]?.metrics.totalBlobs).toBe(3);
        expect(items[0]?.previousRank).toBe(1);
        expect(items[0]?.series[0]).toBe(2);
        expect(items[0]?.series.at(-1)).toBe(1);
      });
    });

    describe("when the window has no rows", () => {
      it("should return no items and totals of zero", async () => {
        const { items, totalItems, totals } = await caller.get({
          entity: "rollup",
          metric: "blobs",
          timeFrame: "30d",
        });

        expect(items).toEqual([]);
        expect(totalItems).toBe(0);
        expect(totals.totalBlobs).toBe(0);
      });
    });

    describe("when the entity is address", () => {
      beforeEach(async () => {
        await ctx.prisma.dailyMetrics.createMany({
          data: [{ rollup: null, periodStart: daysAgo(1), blobs: 20 }].map(
            toNetworkRow
          ),
        });
        await ctx.prisma.addressDailyMetrics.createMany({
          data: [
            {
              address: OPTIMISM_SENDER,
              periodStart: daysAgo(1),
              sentTotalTransactions: 3,
              sentTotalBlobs: 6,
              sentTotalBlobUsageSize: BigInt(3 * BLOB_SIZE),
              sentTotalBlobBaseFee: 600,
              sentTotalExecutionBaseFee: 60,
              sentTotalPriorityFee: 6,
            },
            {
              address: OPTIMISM_SENDER,
              periodStart: daysAgo(3),
              sentTotalTransactions: 2,
              sentTotalBlobs: 4,
              sentTotalBlobBaseFee: 400,
              sentTotalExecutionBaseFee: 40,
              sentTotalPriorityFee: 4,
            },
            {
              address: UNLABELLED_SENDER,
              periodStart: daysAgo(2),
              sentTotalTransactions: 5,
              sentTotalBlobs: 5,
              receivedTotalTransactions: 9,
              receivedTotalBlobs: 90,
              sentTotalBlobBaseFee: 5000,
              sentTotalExecutionBaseFee: null,
              sentTotalPriorityFee: null,
            },
            {
              address: RECEIVER_ONLY,
              periodStart: daysAgo(2),
              receivedTotalTransactions: 50,
              receivedTotalBlobs: 50,
              sentTotalExecutionBaseFee: 0,
              sentTotalPriorityFee: 0,
            },
            {
              address: UNLABELLED_SENDER,
              periodStart: daysAgo(8),
              sentTotalTransactions: 1,
              sentTotalBlobs: 1,
            },
          ],
        });
      });

      it("should order the senders by the blobs that they sent", async () => {
        const { items, totalItems } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(totalItems).toBe(2);
        expect(
          items.map((i) => [i.rank, getAddress(i), i.metrics.totalBlobs])
        ).toEqual([
          [1, OPTIMISM_SENDER, 10],
          [2, UNLABELLED_SENDER, 5],
        ]);
      });

      it("should not return an address that only received transactions", async () => {
        const { items } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(items.map((i) => getAddress(i))).not.toContain(RECEIVER_ONLY);
      });

      it("should return the rollup label of a labelled sender", async () => {
        const { items } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(items.map((i) => i.entity.rollup)).toEqual(["optimism", null]);
      });

      describe("when the category is other", () => {
        it("should return only the senders with no rollup label, with ranks among them", async () => {
          const { items, totalItems } = await caller.get({
            entity: "address",
            category: "other",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(totalItems).toBe(1);
          expect(
            items.map((i) => [i.rank, getAddress(i), i.entity.rollup])
          ).toEqual([[1, UNLABELLED_SENDER, null]]);
        });

        it("should keep the share of the network blobs", async () => {
          const { items } = await caller.get({
            entity: "address",
            category: "other",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(items[0]?.share).toBeCloseTo(5 / 20);
        });
      });

      describe("when the category is rollup", () => {
        it("should return only the senders with a rollup label", async () => {
          const { items } = await caller.get({
            entity: "address",
            category: "rollup",
            metric: "blobs",
            timeFrame: "7d",
          });

          expect(
            items.map((i) => [i.rank, getAddress(i), i.entity.rollup])
          ).toEqual([[1, OPTIMISM_SENDER, "optimism"]]);
        });
      });

      it("should calculate the blob size from the blob count", async () => {
        const { items } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(items[0]?.metrics.totalBlobSize).toBe(BigInt(10 * BLOB_SIZE));
        expect(items[0]?.metrics.totalBlobUsageSize).toBe(
          BigInt(3 * BLOB_SIZE)
        );
      });

      it("should return the share of the network blobs", async () => {
        const { items } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(items.map((i) => i.share)).toEqual([10 / 20, 5 / 20]);
      });

      it("should return the rank of the previous window", async () => {
        const { items } = await caller.get({
          entity: "address",
          metric: "blobs",
          timeFrame: "7d",
        });

        expect(
          items.map((i) => [getAddress(i), i.previousRank, i.isNew])
        ).toEqual([
          [OPTIMISM_SENDER, null, true],
          [UNLABELLED_SENDER, 1, false],
        ]);
      });

      describe("when the metric is fees", () => {
        it("should order by the total fee and put a sender with no execution fee data at the end", async () => {
          const { items } = await caller.get({
            entity: "address",
            metric: "fees",
            timeFrame: "7d",
          });

          expect(
            items.map((i) => [i.rank, getAddress(i), i.metrics.totalFee])
          ).toEqual([
            [1, OPTIMISM_SENDER, BigInt(1110)],
            [null, UNLABELLED_SENDER, null],
          ]);
        });

        describe("when the network total fee is not available", () => {
          const COMPLETE_SENDER = "0xcomplete-sender";

          beforeEach(async () => {
            // The sender with no execution fee data makes the total fee of
            // the network and of the senders with no rollup label NULL.
            await ctx.prisma.dailyMetrics.updateMany({
              where: { rollup: null },
              data: { totalExecutionBaseFee: null, totalPriorityFee: null },
            });
            await ctx.prisma.addressDailyMetrics.createMany({
              data: [
                {
                  address: COMPLETE_SENDER,
                  periodStart: daysAgo(1),
                  sentTotalTransactions: 1,
                  sentTotalBlobs: 1,
                  sentTotalBlobBaseFee: 100,
                  sentTotalExecutionBaseFee: 10,
                  sentTotalPriorityFee: 1,
                },
              ],
            });
          });

          it("should return the share of the total of the senders that have a total fee", async () => {
            const { items, isSharePartial } = await caller.get({
              entity: "address",
              metric: "fees",
              timeFrame: "7d",
            });

            expect(isSharePartial).toBe(true);
            expect(items.map((i) => [getAddress(i), i.share])).toEqual([
              [OPTIMISM_SENDER, 1110 / 1221],
              [COMPLETE_SENDER, 111 / 1221],
              [UNLABELLED_SENDER, null],
            ]);
          });

          describe("when the category is other", () => {
            it("should keep the senders with a rollup label in the total", async () => {
              const { items } = await caller.get({
                entity: "address",
                category: "other",
                metric: "fees",
                timeFrame: "7d",
              });

              expect(items.map((i) => [getAddress(i), i.share])).toEqual([
                [COMPLETE_SENDER, 111 / 1221],
                [UNLABELLED_SENDER, null],
              ]);
            });
          });
        });
      });
    });
  });
});
