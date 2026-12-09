import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import type { TRPCContext } from "../../src";
import { createTestContext } from "../helpers";
import { aggregateAddressMetrics, aggregateMetrics } from "../metrics";
import { createTransactionCaller } from "../tx/caller";
import type { TxCaller } from "../tx/caller";
import { createAddressCaller } from "./caller";
import type { AddressCaller } from "./caller";

// address2 sends and receives blob transactions. address4 only receives.
const BOTH_ROLES = "address2";
const RECEIVER_ONLY = "address4";

type CanonicalTx = {
  hash: string;
  fromId: string;
  toId: string;
  blockTimestamp: Date;
  index: number;
};

function canonicalTxs(ctx: TRPCContext, address: string) {
  return ctx.prisma.$queryRawUnsafe<CanonicalTx[]>(
    `SELECT hash, from_id AS "fromId", to_id AS "toId",
       block_timestamp AS "blockTimestamp", index
     FROM transaction t
     WHERE (from_id = $1 OR to_id = $1)
       AND NOT EXISTS (
         SELECT 1 FROM transaction_fork f
         WHERE f.hash = t.hash AND f.block_hash = t.block_hash
       )
     ORDER BY block_timestamp, index`,
    address
  );
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Returns the start of the current hour or day, in UTC. */
function getCurrentPeriodStart(granularity: "hour" | "day") {
  const now = Date.now();
  const length = granularity === "hour" ? HOUR_MS : DAY_MS;

  return new Date(now - (now % length));
}

/**
 * Creates a daily row two days ago with 1 sent transaction, and a row in the
 * current day with 4 sent transactions.
 */
async function createClosedAndCurrentDayRows(
  ctx: TRPCContext,
  address: string,
  {
    closedUpdatedAt,
    currentUpdatedAt,
  }: { closedUpdatedAt: Date; currentUpdatedAt: Date }
) {
  const today = getCurrentPeriodStart("day");

  await ctx.prisma.addressDailyMetrics.createMany({
    data: [
      {
        address,
        periodStart: new Date(today.getTime() - 2 * DAY_MS),
        sentTotalTransactions: 1,
        sentTotalBlobs: 1,
        updatedAt: closedUpdatedAt,
      },
      {
        address,
        periodStart: today,
        sentTotalTransactions: 4,
        sentTotalBlobs: 4,
        updatedAt: currentUpdatedAt,
      },
    ],
  });
}

describe("address router", () => {
  let caller: AddressCaller;
  let txCaller: TxCaller;
  let ctx: TRPCContext;

  beforeAll(async () => {
    ctx = await createTestContext();
    caller = createAddressCaller(ctx);
    txCaller = createTransactionCaller(ctx);
  });

  beforeEach(async () => {
    await aggregateMetrics(ctx.prisma);
    await aggregateAddressMetrics(ctx.prisma);
  });

  describe("getOverall", () => {
    it("should return the totals of each role for all the time", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);
      const sent = txs.filter((tx) => tx.fromId === BOTH_ROLES);
      const received = txs.filter((tx) => tx.toId === BOTH_ROLES);

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(sent.length).toBeGreaterThan(0);
      expect(received.length).toBeGreaterThan(0);
      expect(data.timeFrame).toBe("All");
      expect(data.sent.totalTransactions).toBe(sent.length);
      expect(data.received.totalTransactions).toBe(received.length);
      expect(data.selfTotalTransactions).toBe(0);
      expect(data.allTime.totalTransactions).toBe(txs.length);
    });

    it("should return the first and the last transaction in either role", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(data.allTime.firstTransaction).toEqual({
        hash: txs[0]?.hash,
        blockTimestamp: txs[0]?.blockTimestamp,
      });
      expect(data.allTime.lastTransaction).toEqual({
        hash: txs.at(-1)?.hash,
        blockTimestamp: txs.at(-1)?.blockTimestamp,
      });
    });

    it("should count the active days in either role", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);
      const days = new Set(
        txs.map((tx) => tx.blockTimestamp.toISOString().slice(0, 10))
      );

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(data.allTime.activeDays).toBe(days.size);
    });

    it("should return the longest run of consecutive active days", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);
      const days = [
        ...new Set(
          txs.map((tx) => tx.blockTimestamp.toISOString().slice(0, 10))
        ),
      ].sort();
      const DAY_MS = 24 * 60 * 60 * 1000;
      let longest = 0;
      let current = 0;

      days.forEach((day, i) => {
        const prev = days[i - 1];
        const isNextDay =
          prev !== undefined &&
          new Date(day).getTime() - new Date(prev).getTime() === DAY_MS;

        current = isNextDay ? current + 1 : 1;
        longest = Math.max(longest, current);
      });

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(longest).toBeGreaterThan(0);
      expect(data.allTime.longestStreak).toBe(longest);
    });

    it("should return the longest gap between two active days", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);
      const days = [
        ...new Set(
          txs.map((tx) => tx.blockTimestamp.toISOString().slice(0, 10))
        ),
      ].sort();
      const DAY_MS = 24 * 60 * 60 * 1000;
      const longest = days.reduce((max, day, i) => {
        const prev = days[i - 1];

        return prev === undefined
          ? max
          : Math.max(
              max,
              (new Date(day).getTime() - new Date(prev).getTime()) / DAY_MS - 1
            );
      }, 0);

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(data.allTime.longestGap).toBe(longest);
    });

    it("should count only the days between two active days as a gap", async () => {
      const address = "0x00000000000000000000000000000000000000aa";

      // The gaps are 0, 3 and 2 days.
      await ctx.prisma.addressDailyMetrics.createMany({
        data: ["2026-01-01", "2026-01-02", "2026-01-06", "2026-01-09"].map(
          (day) => ({
            address,
            periodStart: new Date(day),
            sentTotalTransactions: 1,
          })
        ),
      });

      const { data } = await caller.getOverall({ address });

      expect(data.allTime.longestGap).toBe(3);
    });

    it("should return the category and the rollup of the address", async () => {
      const dbAddress = await ctx.prisma.address.findUniqueOrThrow({
        where: { address: BOTH_ROLES },
      });

      const { data } = await caller.getOverall({ address: BOTH_ROLES });

      expect(data.rollup).toBe(dbAddress.rollup?.toLowerCase() ?? null);
      expect(data.category).toBe(dbAddress.rollup ? "rollup" : "other");
    });

    it("should return a null category for an unknown address", async () => {
      const { data } = await caller.getOverall({
        address: "0x0000000000000000000000000000000000000001",
      });

      expect(data.category).toBeNull();
      expect(data.rollup).toBeNull();
    });

    it("should match a checksummed address", async () => {
      const { data } = await caller.getOverall({
        address: RECEIVER_ONLY.toUpperCase(),
      });

      expect(data.address).toBe(RECEIVER_ONLY);
      expect(data.received.totalTransactions).toBeGreaterThan(0);
      expect(data.sent.totalTransactions).toBe(0);
      expect(data.sent.totalBlobBaseFeeUsd).toBeNull();
    });

    it("should add the daily rows after aggregatedUntil", async () => {
      const before = await caller.getOverall({ address: BOTH_ROLES });

      // An all-time row from an older run, which does not have the days
      // after aggregatedUntil yet.
      await ctx.prisma.addressAllTimeMetrics.update({
        where: { address: BOTH_ROLES },
        data: {
          aggregatedUntil: new Date("2000-01-01"),
          sentTotalTransactions: 0,
          receivedTotalTransactions: 0,
        },
      });

      const after = await caller.getOverall({ address: BOTH_ROLES });

      expect(after.data.sent.totalTransactions).toBe(
        before.data.sent.totalTransactions
      );
      expect(after.data.received.totalTransactions).toBe(
        before.data.received.totalTransactions
      );
    });

    it("should return the totals of a time frame", async () => {
      const { data: all } = await caller.getOverall({ address: BOTH_ROLES });
      const { data: lastDay } = await caller.getOverall({
        address: BOTH_ROLES,
        timeFrame: "1d",
      });

      expect(lastDay.timeFrame).toBe("1d");
      expect(lastDay.sent.totalTransactions).toBeLessThanOrEqual(
        all.sent.totalTransactions
      );
      expect(lastDay.network.totalBlobs).toBeLessThanOrEqual(
        all.network.totalBlobs
      );
    });

    it("should return zero values for an unknown address", async () => {
      const { data } = await caller.getOverall({
        address: "0x0000000000000000000000000000000000000001",
      });

      expect(data.sent.totalTransactions).toBe(0);
      expect(data.received.totalTransactions).toBe(0);
      expect(data.allTime.firstTransaction).toBeNull();
      expect(data.allTime.activeDays).toBe(0);
      expect(data.allTime.longestStreak).toBe(0);
      expect(data.allTime.longestGap).toBe(0);
    });
  });

  describe("getTimeseries", () => {
    it("should return one value of each role for each day, with no gaps", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);

      const { data } = await caller.getTimeseries({ address: BOTH_ROLES });

      expect(data.granularity).toBe("day");
      expect(data.timestamps[0]?.toISOString().slice(0, 10)).toBe(
        txs[0]?.blockTimestamp.toISOString().slice(0, 10)
      );

      for (let i = 1; i < data.timestamps.length; i++) {
        const prev = data.timestamps[i - 1] as Date;
        const curr = data.timestamps[i] as Date;
        expect(curr.getTime() - prev.getTime()).toBe(24 * 60 * 60 * 1000);
      }

      for (const series of [data.sent, data.received]) {
        expect(series.totalTransactions).toHaveLength(data.timestamps.length);
      }
      expect(data.network.totalBlobs).toHaveLength(data.timestamps.length);

      const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
      expect(sum(data.sent.totalTransactions)).toBe(
        txs.filter((tx) => tx.fromId === BOTH_ROLES).length
      );
      expect(sum(data.received.totalTransactions)).toBe(
        txs.filter((tx) => tx.toId === BOTH_ROLES).length
      );
    });

    it("should return the self-sends and their blobs of each period", async () => {
      const address = "0x00000000000000000000000000000000000000bb";
      const day = new Date();

      day.setUTCHours(0, 0, 0, 0);
      day.setUTCDate(day.getUTCDate() - 2);

      // Two self-sends with 3 blobs in all. They are also in both roles.
      await ctx.prisma.addressDailyMetrics.create({
        data: {
          address,
          periodStart: day,
          sentTotalTransactions: 2,
          sentTotalBlobs: 3,
          receivedTotalTransactions: 2,
          receivedTotalBlobs: 3,
          selfTotalTransactions: 2,
          selfTotalBlobs: 3,
        },
      });

      const { data } = await caller.getTimeseries({
        address,
        includeCurrentPeriod: "true",
      });

      expect(data.timestamps[0]?.getTime()).toBe(day.getTime());
      expect(data.selfTotalTransactions).toEqual([2, 0, 0]);
      expect(data.selfTotalBlobs).toEqual([3, 0, 0]);
    });

    it("should use hours for the 1d and 7d time frames", async () => {
      const { data } = await caller.getTimeseries({
        address: BOTH_ROLES,
        timeFrame: "7d",
      });

      expect(data.granularity).toBe("hour");
    });

    describe("when the granularity is week", () => {
      it("should return weeks that start on Monday, with no gaps", async () => {
        const txs = await canonicalTxs(ctx, BOTH_ROLES);

        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          granularity: "week",
          includeCurrentPeriod: "true",
        });

        expect(data.granularity).toBe("week");
        expect(data.timestamps.length).toBeGreaterThan(0);

        for (const [i, timestamp] of data.timestamps.entries()) {
          expect(timestamp.getUTCDay()).toBe(1);
          expect(timestamp.getUTCHours()).toBe(0);

          const prev = data.timestamps[i - 1];

          if (prev) {
            expect(timestamp.getTime() - prev.getTime()).toBe(7 * DAY_MS);
          }
        }

        const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
        expect(sum(data.sent.totalTransactions)).toBe(
          txs.filter((tx) => tx.fromId === BOTH_ROLES).length
        );
        expect(sum(data.received.totalTransactions)).toBe(
          txs.filter((tx) => tx.toId === BOTH_ROLES).length
        );
        expect(data.network.totalBlobs).toHaveLength(data.timestamps.length);
      });

      it("should start at the first week that starts in the time frame", async () => {
        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          timeFrame: "30d",
          granularity: "week",
          includeCurrentPeriod: "true",
        });
        const first = data.timestamps[0]?.getTime() ?? 0;
        const current = data.currentPeriod?.timestamp.getTime() ?? 0;

        expect(data.timestamps[0]?.getUTCDay()).toBe(1);
        expect(data.timestamps.at(-1)?.getTime()).toBe(current);
        // The 30 days end at the start of the current week. The first week
        // is the first one that starts in these days.
        expect(first).toBeGreaterThanOrEqual(current - 30 * DAY_MS);
        expect(first).toBeLessThan(current - 23 * DAY_MS);
      });
    });

    describe("when the time frame does not allow the granularity", () => {
      it("should throw a bad request error", async () => {
        await expect(
          caller.getTimeseries({
            address: BOTH_ROLES,
            timeFrame: "1d",
            granularity: "week",
          })
        ).rejects.toMatchObject({ code: "BAD_REQUEST" });
      });
    });

    describe("when includeCurrentPeriod is not set", () => {
      it("should stop at the last closed period", async () => {
        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          timeFrame: "7d",
        });

        expect(data.timestamps).toHaveLength(7 * 24);
        expect(data.timestamps.at(-1)?.getTime()).toBe(
          getCurrentPeriodStart("hour").getTime() - HOUR_MS
        );
      });

      it("should stop at the last closed day for a daily time frame", async () => {
        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          timeFrame: "30d",
        });

        expect(data.granularity).toBe("day");
        expect(data.timestamps).toHaveLength(30);
        expect(data.timestamps.at(-1)?.getTime()).toBe(
          getCurrentPeriodStart("day").getTime() - DAY_MS
        );
      });

      it("should not return the current period", async () => {
        const { data } = await caller.getTimeseries({ address: BOTH_ROLES });

        expect(data.currentPeriod).toBeUndefined();
      });

      describe("when the address has rows in closed periods and in the current period", () => {
        const address = "0x00000000000000000000000000000000000000dd";
        const closedUpdatedAt = new Date("2026-01-01T00:00:00Z");
        const currentUpdatedAt = new Date("2026-01-02T00:00:00Z");

        beforeEach(async () => {
          await createClosedAndCurrentDayRows(ctx, address, {
            closedUpdatedAt,
            currentUpdatedAt,
          });
        });

        it("should not include the values of the current period", async () => {
          const { data } = await caller.getTimeseries({ address });

          expect(data.timestamps.at(-1)?.getTime()).toBe(
            getCurrentPeriodStart("day").getTime() - DAY_MS
          );
          expect(data.sent.totalTransactions).toEqual([1, 0]);
        });

        it("should return the updatedAt of the closed periods", async () => {
          const { data } = await caller.getTimeseries({ address });

          expect(data.updatedAt).toEqual(closedUpdatedAt);
        });
      });

      describe("when the address has rows only in the current period", () => {
        it("should return an empty timeseries", async () => {
          const address = "0x00000000000000000000000000000000000000cc";

          await ctx.prisma.addressDailyMetrics.create({
            data: {
              address,
              periodStart: getCurrentPeriodStart("day"),
              sentTotalTransactions: 1,
              sentTotalBlobs: 1,
            },
          });

          const { data } = await caller.getTimeseries({ address });

          expect(data.timestamps).toEqual([]);
          expect(data.sent.totalTransactions).toEqual([]);
          expect(data.updatedAt).toBeNull();
        });
      });
    });

    describe("when includeCurrentPeriod is true", () => {
      it("should end with the current period", async () => {
        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          timeFrame: "7d",
          includeCurrentPeriod: "true",
        });
        const currentHour = getCurrentPeriodStart("hour");

        expect(data.timestamps).toHaveLength(7 * 24 + 1);
        expect(data.timestamps.at(-1)?.getTime()).toBe(currentHour.getTime());
        expect(data.currentPeriod?.timestamp).toEqual(currentHour);
      });

      describe("when the address has rows in closed periods and in the current period", () => {
        const address = "0x00000000000000000000000000000000000000ee";
        const closedUpdatedAt = new Date("2026-01-01T00:00:00Z");
        const currentUpdatedAt = new Date("2026-01-02T00:00:00Z");

        beforeEach(async () => {
          await createClosedAndCurrentDayRows(ctx, address, {
            closedUpdatedAt,
            currentUpdatedAt,
          });
        });

        it("should include the partial values of the current period", async () => {
          const { data } = await caller.getTimeseries({
            address,
            includeCurrentPeriod: "true",
          });

          expect(data.sent.totalTransactions).toEqual([1, 0, 4]);
        });

        it("should return the updatedAt of the current period", async () => {
          const { data } = await caller.getTimeseries({
            address,
            includeCurrentPeriod: "true",
          });

          expect(data.currentPeriod).toEqual({
            timestamp: getCurrentPeriodStart("day"),
            updatedAt: currentUpdatedAt,
          });
          expect(data.updatedAt).toEqual(currentUpdatedAt);
        });
      });
    });

    describe("when includeCurrentPeriod is false", () => {
      it("should not include the current period", async () => {
        const { data } = await caller.getTimeseries({
          address: BOTH_ROLES,
          timeFrame: "7d",
          includeCurrentPeriod: "false",
        });

        expect(data.timestamps).toHaveLength(7 * 24);
        expect(data.currentPeriod).toBeUndefined();
      });
    });
  });

  describe("tx.getAll address filter", () => {
    it("should return the transactions in either role", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);

      const { transactions } = await txCaller.getAll({
        address: BOTH_ROLES,
        ps: 100,
      });

      expect(transactions.map((tx) => tx.hash).sort()).toEqual(
        txs.map((tx) => tx.hash).sort()
      );
    });

    it("should count the transactions in either role", async () => {
      const txs = await canonicalTxs(ctx, BOTH_ROLES);

      const { totalTransactions } = await txCaller.getAll({
        address: BOTH_ROLES,
        count: true,
      });

      expect(totalTransactions).toBe(txs.length);
    });
  });
});
