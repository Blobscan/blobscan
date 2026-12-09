import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { Prisma } from "@blobscan/db";

import type { TRPCContext } from "../../src";
import { outputSchema } from "../../src/routers/stats/getAddressActivity";
import { getTimeFrameStart } from "../../src/time-frames";
import { createTestContext } from "../helpers";
import { aggregateMetrics } from "../metrics";
import { runTRPCQueryCacheTests } from "../test-suites/cache";
import type { StatsCaller } from "./caller";
import { createStatsCaller } from "./caller";

// The fixtures have these daily rows of the address metrics (the system date
// is 2023-09-01):
// - senders: 0x6887… (2022-10-16, 2023-08-20, 2023-08-28, 2023-08-31),
//   address1 and address3 (2022-10-16), 0x5050… (2023-05-10, 2023-08-20),
//   address2 (2023-08-03, 2023-08-31), 0xc1b6… (2023-08-20), address3
//   (2023-08-20) and address5 (2023-08-20, 2023-08-28, 2023-08-31).
// - receivers: address2 (2022-10-16, 2023-08-20), address3 (2023-05-10),
//   address4 (2022-10-16 and all the days of August), address6 (2022-10-16,
//   2023-08-20, 2023-08-31).
// The rollups of the active senders since the start, from the address rows
// and address.rollup.
async function getSenderRollups(
  prisma: TRPCContext["prisma"],
  table: "address_hourly_metrics" | "address_daily_metrics",
  start: Date
) {
  const rows = await prisma.$queryRaw<{ rollup: string }[]>`
    SELECT DISTINCT a.rollup::TEXT AS rollup
    FROM ${Prisma.raw(table)} m
      JOIN address a ON a.address = m.address
    WHERE m.is_sender AND a.rollup IS NOT NULL
      AND m.period_start >= ${start}::TIMESTAMP
  `;

  return rows.map(({ rollup }) => rollup);
}

describe("getAddressActivity", () => {
  let ctx: TRPCContext;
  let caller: StatsCaller;
  let uncachedCaller: StatsCaller;

  beforeAll(async () => {
    ctx = await createTestContext({ withRedis: true });
    caller = createStatsCaller(ctx);
    uncachedCaller = createStatsCaller(await createTestContext());
  });

  beforeEach(async () => {
    await aggregateMetrics(ctx.prisma);
  });

  runTRPCQueryCacheTests({
    procedureCall() {
      return caller.getAddressActivity({ timeFrame: "30d" });
    },
    procedureInput: { timeFrame: "30d" },
    procedureName: "statsGetAddressActivity",
    outputSchema,
    ttlProvided: 60,
  });

  describe("when the time frame has days", () => {
    it("should count each active address one time, also when it is active on many days", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "30d",
      });

      // 0x6887… sends on three days of the time frame.
      expect(data.senders.uniqueActive).toBe(6);
      expect(data.receivers.uniqueActive).toBe(3);
      expect(data.addresses.uniqueActive).toBe(8);
    });

    it("should count as new only the addresses with no earlier activity in the role", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "30d",
      });

      // address2 received before the time frame, thus it is a new sender but
      // not a new address.
      expect(data.senders.new).toBe(3);
      expect(data.receivers.new).toBe(0);
      expect(data.addresses.new).toBe(2);
    });

    it("should give the mean number of active days of the active addresses", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "7d",
      });

      // 2023-08-28 has 3 rows and 2023-08-31 has 5 rows.
      expect(data.senders.avgActiveDays).toBeCloseTo(5 / 3);
      expect(data.receivers.avgActiveDays).toBeCloseTo(3 / 2);
      expect(data.addresses.avgActiveDays).toBeCloseTo(8 / 5);
    });

    it("should give the lowest and the highest active days of one address", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "7d",
      });

      // 0x6887… and address5 send on two days. address2 sends on one day.
      expect(data.senders).toMatchObject({
        minActiveDays: 1,
        maxActiveDays: 2,
      });
      expect(data.receivers).toMatchObject({
        minActiveDays: 1,
        maxActiveDays: 2,
      });
      expect(data.addresses).toMatchObject({
        minActiveDays: 1,
        maxActiveDays: 2,
      });
    });

    it("should give no lowest and highest active days when no address is active", async () => {
      await ctx.prisma.addressDailyMetrics.deleteMany();

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "7d",
      });

      const noActiveAddress = {
        uniqueActive: 0,
        minActiveDays: null,
        maxActiveDays: null,
      };

      expect(data.senders).toMatchObject(noActiveAddress);
      expect(data.receivers).toMatchObject(noActiveAddress);
      expect(data.addresses).toMatchObject(noActiveAddress);
    });

    it("should add up the active values of the daily rows of the network metrics", async () => {
      // The time frame has 3 active senders, 2 active receivers and 5 active
      // addresses.
      const { count } = await ctx.prisma.dailyMetrics.updateMany({
        where: {
          category: null,
          rollup: null,
          periodStart: { gte: getTimeFrameStart("7d", "day") },
        },
        data: {
          totalActiveSenders: 6,
          totalActiveReceivers: 3,
          totalActiveAddresses: 10,
        },
      });

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "7d",
      });

      expect(count).toBeGreaterThan(1);
      expect(data.senders.avgActiveDays).toBeCloseTo((6 * count) / 3);
      expect(data.receivers.avgActiveDays).toBeCloseTo((3 * count) / 2);
      expect(data.addresses.avgActiveDays).toBeCloseTo((10 * count) / 5);
    });

    it("should count no active days for the days with no activity values", async () => {
      await ctx.prisma.dailyMetrics.updateMany({
        where: { category: null, rollup: null },
        data: {
          totalActiveSenders: null,
          totalActiveReceivers: null,
          totalActiveAddresses: null,
        },
      });

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "7d",
      });

      expect(data.senders.uniqueActive).toBe(3);
      expect(data.senders.avgActiveDays).toBe(0);
      expect(data.addresses.avgActiveDays).toBe(0);
    });

    it("should count the rollups of the active senders of the time frame", async () => {
      const rollups = await getSenderRollups(
        ctx.prisma,
        "address_daily_metrics",
        getTimeFrameStart("30d", "day")
      );

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "30d",
      });

      expect(rollups.length).toBeGreaterThan(0);
      expect(data.activeRollups).toBe(rollups.length);
    });

    it("should not count a rollup whose network rows have no active sender", async () => {
      const start = getTimeFrameStart("30d", "day");
      const [rollup, ...otherRollups] = await getSenderRollups(
        ctx.prisma,
        "address_daily_metrics",
        start
      );
      await ctx.prisma.$executeRaw`
        UPDATE daily_metrics SET total_active_senders = 0
        WHERE rollup = ${rollup}::rollup AND period_start >= ${start}::DATE
      `;

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "30d",
      });

      expect(data.activeRollups).toBe(otherRollups.length);
    });
  });

  describe("when the time frame is 1d", () => {
    it("should read the hours of the last day", async () => {
      await ctx.prisma.addressDailyMetrics.deleteMany();

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(data.senders.uniqueActive).toBe(3);
      expect(data.receivers.uniqueActive).toBe(2);
      expect(data.addresses.uniqueActive).toBe(5);
    });

    it("should add up the new addresses of the hours of the network metrics", async () => {
      const hours = {
        category: null,
        rollup: null,
        periodStart: { gte: new Date("2023-08-31T00:00:00Z") },
      };
      const { count } = await ctx.prisma.hourlyMetrics.updateMany({
        where: hours,
        data: {
          totalUniqueSenders: 1,
          totalUniqueReceivers: 2,
          totalNewAddresses: 3,
        },
      });

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(count).toBeGreaterThan(1);
      expect(data.senders.new).toBe(count);
      expect(data.receivers.new).toBe(2 * count);
      expect(data.addresses.new).toBe(3 * count);
    });

    it("should count the active days of only the addresses of the hours of the last day", async () => {
      // address5 sends on 2023-08-31. Without its hours, it is not active in
      // the hours of the last day. Its daily row is not an active day of the
      // time frame.
      await ctx.prisma.addressHourlyMetrics.deleteMany({
        where: { address: "address5" },
      });

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(data.senders.uniqueActive).toBe(2);
      expect(data.senders.avgActiveDays).toBe(1);
    });

    it("should count two active days for an address that is active on the two days of the hours", async () => {
      // The three senders of the time frame send on 2023-08-31. address2
      // also sends in the current hour, which is on 2023-09-01.
      await ctx.prisma.$executeRaw`
        INSERT INTO address_hourly_metrics
          (address, period_start, sent_total_transactions)
        VALUES
          ('address2', ${getTimeFrameStart(
            "1d",
            "hour"
          )}::TIMESTAMP + INTERVAL '1 day', 1)
      `;

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(data.senders.uniqueActive).toBe(3);
      expect(data.senders.avgActiveDays).toBeCloseTo(4 / 3);
      expect(data.senders).toMatchObject({
        minActiveDays: 1,
        maxActiveDays: 2,
      });
    });

    it("should count one active day for an address with many hours in one day", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(data.senders).toMatchObject({
        minActiveDays: 1,
        maxActiveDays: 1,
      });
    });

    it("should count the rollups of the hourly rows of the network metrics", async () => {
      const rollups = await getSenderRollups(
        ctx.prisma,
        "address_hourly_metrics",
        getTimeFrameStart("1d", "hour")
      );

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "1d",
      });

      expect(rollups.length).toBeGreaterThan(0);
      expect(data.activeRollups).toBe(rollups.length);
    });
  });

  describe("when the time frame is All", () => {
    it("should give the same values as the all-time network metrics", async () => {
      const [{ data }, allTime] = await Promise.all([
        uncachedCaller.getAddressActivity({ timeFrame: "All" }),
        ctx.prisma.allTimeMetrics.findFirstOrThrow({
          where: { category: null, rollup: null },
        }),
      ]);

      expect(data.senders).toMatchObject({ uniqueActive: 7, new: 7 });
      expect(data.receivers).toMatchObject({ uniqueActive: 4, new: 4 });
      expect(data.addresses).toMatchObject({ uniqueActive: 9, new: 9 });
      expect(data.activeRollups).toBe(allTime.totalActiveRollups);
      expect(allTime).toMatchObject({
        totalActiveSenders: 7,
        totalActiveReceivers: 4,
        totalActiveAddresses: 9,
      });
    });

    it("should give no lowest and highest active days", async () => {
      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "All",
      });

      const noActiveDaysRange = { minActiveDays: null, maxActiveDays: null };

      expect(data.senders).toMatchObject(noActiveDaysRange);
      expect(data.receivers).toMatchObject(noActiveDaysRange);
      expect(data.addresses).toMatchObject(noActiveDaysRange);
    });

    it("should read the all-time row of the network metrics", async () => {
      await ctx.prisma.allTimeMetrics.updateMany({
        where: { category: null, rollup: null },
        data: { totalActiveSenders: 42, totalNewAddresses: 43 },
      });

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "All",
      });

      expect(data.senders.uniqueActive).toBe(42);
      expect(data.addresses.new).toBe(43);
    });

    it("should give zeros when the all-time row is missing", async () => {
      await ctx.prisma.allTimeMetrics.deleteMany();

      const { data } = await uncachedCaller.getAddressActivity({
        timeFrame: "All",
      });

      expect(data.senders).toMatchObject({ uniqueActive: 0, new: 0 });
      expect(data.activeRollups).toBe(0);
    });
  });
});
