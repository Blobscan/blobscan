import { Prisma } from "@blobscan/db";
import type { TimeFrame } from "@blobscan/zod";
import { timeFrameSchema, z } from "@blobscan/zod";

import type { TRPCContext } from "../../context";
import { publicProcedure } from "../../procedures";
import { getTimeFrameStart } from "../../time-frames";
import { cacheTRPCQuery, normalize } from "../../utils";
import { buildStatsPath } from "./helpers";

// The current day is included, and Dagster updates the address metrics every
// 10 minutes. Thus the cache is short, the same as the current period of
// stats.getTimeseries.
const CACHE_TTL_SECONDS = 60;

const inputSchema = z.object({
  timeFrame: timeFrameSchema
    .default("All")
    .describe(
      "The time frame. It is the hours of the last day for `1d`, and the days of the time frame for the other time frames. The current period is included, and its values are partial."
    ),
});

type Input = z.output<typeof inputSchema>;

const roleActivitySchema = z.object({
  uniqueActive: z
    .number()
    .int()
    .nonnegative()
    .describe(
      "The addresses that are active in the time frame. An address counts one time."
    ),
  new: z
    .number()
    .int()
    .nonnegative()
    .describe(
      "The active addresses with their first activity in the time frame."
    ),
  avgActiveDays: z
    .number()
    .nonnegative()
    .describe(
      "The mean number of active days of the active addresses in the time frame. It is 0 when no address is active."
    ),
  minActiveDays: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe(
      "The lowest number of active days of one active address in the time frame. It is null for the `All` time frame, and when no address is active."
    ),
  maxActiveDays: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe(
      "The highest number of active days of one active address in the time frame. It is null for the `All` time frame, and when no address is active."
    ),
});

type RoleActivity = z.infer<typeof roleActivitySchema>;

export const outputSchema = z
  .object({
    data: z.object({
      timeFrame: timeFrameSchema,
      senders: roleActivitySchema.describe(
        "The addresses that sent a blob transaction."
      ),
      receivers: roleActivitySchema.describe(
        "The addresses that received a blob transaction that is not a self-send."
      ),
      addresses: roleActivitySchema.describe("The addresses in either role."),
      activeRollups: z
        .number()
        .int()
        .nonnegative()
        .describe(
          "The rollups with at least one active sender in the time frame."
        ),
    }),
  })
  .transform(normalize);

type Output = z.input<typeof outputSchema>;

type Role = "senders" | "receivers" | "addresses";

/** The values of one role, before the mean is calculated. */
type RoleCounts = {
  uniqueActive: number;
  new: number;
  activeDays: number;
  minActiveDays: number | null;
  maxActiveDays: number | null;
};

type ActivityCounts = Record<Role, RoleCounts> & { activeRollups: number };

/** A row with one column for each role, for example `active_senders`. */
type RoleRow<P extends string> = Record<`${P}_${Role}`, number | null>;

/**
 * The active and the new addresses of each role, the lowest and the highest
 * active days of one address of each role, and the active rollups.
 */
type CountsRow = RoleRow<"active" | "new" | "min_days" | "max_days"> & {
  active_rollups: number | null;
};

// The active roles of an address row (generated columns of the address
// metrics tables). An address is active when it has at least one of them.
const IS_ACTIVE = Prisma.sql`(is_sender OR is_receiver)`;

/**
 * Returns the active and the new addresses of each role, and the active
 * rollups, for a time frame that is not `All`.
 *
 * The active addresses are distinct counts of the address metrics rows of
 * the time frame. An address is new in one period only, so the new addresses
 * of the time frame are the sum of the new addresses of its periods in the
 * network metrics.
 *
 * The lowest and the highest active days of one address come from the same
 * address rows: the days of the rows of each address and role. They need no
 * other read of the address tables.
 *
 * The active rollups come from the rollup rows of the network metrics. Dagster
 * writes the active senders of each rollup with the rollup of the address
 * (address.rollup). Thus a rollup is active in the time frame when one of its
 * rows has an active sender, and the address rows need no join to address.
 * After a rollup change, the rows have the earlier rollup until
 * backfill_rollup_change runs the network metrics again.
 */
async function getTimeFrameCounts(
  prisma: TRPCContext["prisma"],
  timeFrame: Exclude<TimeFrame, "All">
) {
  const isHourly = timeFrame === "1d";
  const addressTable = Prisma.raw(
    isHourly ? "address_hourly_metrics" : "address_daily_metrics"
  );
  const networkTable = Prisma.raw(
    isHourly ? "hourly_metrics" : "daily_metrics"
  );
  const start = getTimeFrameStart(timeFrame, isHourly ? "hour" : "day");

  const [row] = await prisma.$queryRaw<CountsRow[]>`
    WITH frame AS (
      SELECT
        address,
        BOOL_OR(is_sender)    AS is_sender,
        BOOL_OR(is_receiver)  AS is_receiver,
        -- The hours of an address can be in the same day.
        COUNT(DISTINCT period_start::DATE)
          FILTER (WHERE is_sender)::INT     AS sender_days,
        COUNT(DISTINCT period_start::DATE)
          FILTER (WHERE is_receiver)::INT   AS receiver_days,
        COUNT(DISTINCT period_start::DATE)
          FILTER (WHERE ${IS_ACTIVE})::INT  AS address_days
      FROM ${addressTable}
      WHERE period_start >= ${start}::TIMESTAMP
      GROUP BY address
    ),
    new_addresses AS (
      SELECT
        SUM(total_unique_senders)::INT    AS new_senders,
        SUM(total_unique_receivers)::INT  AS new_receivers,
        SUM(total_new_addresses)::INT     AS new_addresses
      FROM ${networkTable}
      WHERE category IS NULL
        AND rollup IS NULL
        AND period_start >= ${start}::TIMESTAMP
    ),
    active AS (
      SELECT
        COUNT(*) FILTER (WHERE is_sender)::INT     AS active_senders,
        COUNT(*) FILTER (WHERE is_receiver)::INT   AS active_receivers,
        COUNT(*) FILTER (WHERE ${IS_ACTIVE})::INT  AS active_addresses,
        MIN(sender_days) FILTER (WHERE is_sender)       AS min_days_senders,
        MAX(sender_days) FILTER (WHERE is_sender)       AS max_days_senders,
        MIN(receiver_days) FILTER (WHERE is_receiver)   AS min_days_receivers,
        MAX(receiver_days) FILTER (WHERE is_receiver)   AS max_days_receivers,
        MIN(address_days) FILTER (WHERE ${IS_ACTIVE})   AS min_days_addresses,
        MAX(address_days) FILTER (WHERE ${IS_ACTIVE})   AS max_days_addresses
      FROM frame
    ),
    rollups AS (
      SELECT COUNT(DISTINCT rollup)::INT AS active_rollups
      FROM ${networkTable}
      WHERE rollup IS NOT NULL
        AND total_active_senders > 0
        AND period_start >= ${start}::TIMESTAMP
    )
    SELECT * FROM active CROSS JOIN new_addresses CROSS JOIN rollups
  `;

  return row;
}

/**
 * Returns the active addresses of each role and the active rollups since the
 * start. Since the start, each active address is also new. Dagster
 * calculates these values for the all-time row of the network metrics, from
 * the address all-time metrics and the daily rows after them.
 *
 * The lowest and the highest active days of one address are not known: they
 * need all the address daily rows, and the all-time rows do not have them.
 */
async function getAllTimeCounts(
  prisma: TRPCContext["prisma"]
): Promise<CountsRow | undefined> {
  const allTime = await prisma.allTimeMetrics.findFirst({
    where: { category: null, rollup: null },
    select: {
      totalActiveSenders: true,
      totalActiveReceivers: true,
      totalActiveAddresses: true,
      totalUniqueSenders: true,
      totalUniqueReceivers: true,
      totalNewAddresses: true,
      totalActiveRollups: true,
    },
  });

  if (!allTime) {
    return undefined;
  }

  return {
    active_senders: allTime.totalActiveSenders,
    active_receivers: allTime.totalActiveReceivers,
    active_addresses: allTime.totalActiveAddresses,
    new_senders: allTime.totalUniqueSenders,
    new_receivers: allTime.totalUniqueReceivers,
    new_addresses: allTime.totalNewAddresses,
    active_rollups: allTime.totalActiveRollups,
    min_days_senders: null,
    max_days_senders: null,
    min_days_receivers: null,
    max_days_receivers: null,
    min_days_addresses: null,
    max_days_addresses: null,
  };
}

/**
 * Returns the active days of each role for the `1d` time frame: one active
 * day for each address and day of the address hourly rows of the time frame.
 *
 * The hours of the time frame can be in two days. The daily rows of these
 * days also count the addresses that are active only in the hours before the
 * time frame. Thus they cannot give the active days of the addresses of the
 * time frame.
 */
async function getLastDayActiveDays(prisma: TRPCContext["prisma"]) {
  const start = getTimeFrameStart("1d", "hour");

  const [row] = await prisma.$queryRaw<RoleRow<"days">[]>`
    SELECT
      COUNT(*) FILTER (WHERE is_sender)::INT     AS days_senders,
      COUNT(*) FILTER (WHERE is_receiver)::INT   AS days_receivers,
      COUNT(*) FILTER (WHERE ${IS_ACTIVE})::INT  AS days_addresses
    FROM (
      SELECT
        BOOL_OR(is_sender)    AS is_sender,
        BOOL_OR(is_receiver)  AS is_receiver
      FROM address_hourly_metrics
      WHERE period_start >= ${start}::TIMESTAMP
      GROUP BY address, DATE_TRUNC('day', period_start)
    ) address_days
  `;

  return row;
}

/**
 * Returns the active days of each role: the sum of the active values of the
 * global daily rows of the network metrics in the time frame. Each value is
 * the count of the active address daily rows of that day. The `1d` time
 * frame reads the address hourly rows (see getLastDayActiveDays).
 */
async function getActiveDays(
  prisma: TRPCContext["prisma"],
  timeFrame: TimeFrame
) {
  if (timeFrame === "1d") {
    return getLastDayActiveDays(prisma);
  }

  const start = getTimeFrameStart(timeFrame, "day");
  const since = start
    ? Prisma.sql`AND period_start >= ${start}::DATE`
    : Prisma.empty;

  // The active values of a global daily row are the counts of the active
  // address daily rows of that day. Thus their sum is the active days, and
  // the query reads one row for each day, not one row for each address and
  // day. A day with NULL values (before the backfill) adds 0.
  const [row] = await prisma.$queryRaw<RoleRow<"days">[]>`
    SELECT
      COALESCE(SUM(total_active_senders), 0)::INT   AS days_senders,
      COALESCE(SUM(total_active_receivers), 0)::INT AS days_receivers,
      COALESCE(SUM(total_active_addresses), 0)::INT AS days_addresses
    FROM daily_metrics
    WHERE category IS NULL AND rollup IS NULL
    ${since}
  `;

  return row;
}

async function getActivityCounts(
  prisma: TRPCContext["prisma"],
  timeFrame: TimeFrame
): Promise<ActivityCounts> {
  const [counts, days] = await Promise.all([
    timeFrame === "All"
      ? getAllTimeCounts(prisma)
      : getTimeFrameCounts(prisma, timeFrame),
    getActiveDays(prisma, timeFrame),
  ]);

  const roleCounts = (role: Role): RoleCounts => ({
    uniqueActive: counts?.[`active_${role}`] ?? 0,
    new: counts?.[`new_${role}`] ?? 0,
    activeDays: days?.[`days_${role}`] ?? 0,
    minActiveDays: counts?.[`min_days_${role}`] ?? null,
    maxActiveDays: counts?.[`max_days_${role}`] ?? null,
  });

  return {
    senders: roleCounts("senders"),
    receivers: roleCounts("receivers"),
    addresses: roleCounts("addresses"),
    activeRollups: counts?.active_rollups ?? 0,
  };
}

/** The mean active days are the active daily rows ÷ the unique active addresses. */
function toRoleActivity({
  uniqueActive,
  new: newAddresses,
  activeDays,
  minActiveDays,
  maxActiveDays,
}: RoleCounts): RoleActivity {
  return {
    uniqueActive,
    new: newAddresses,
    avgActiveDays: uniqueActive ? activeDays / uniqueActive : 0,
    minActiveDays,
    maxActiveDays,
  };
}

const getActivity = cacheTRPCQuery(
  async ({
    ctx: { prisma },
    input: { timeFrame },
  }: {
    ctx: TRPCContext;
    input: Input;
  }): Promise<Output> => {
    const counts = await getActivityCounts(prisma, timeFrame);

    return {
      data: {
        timeFrame,
        senders: toRoleActivity(counts.senders),
        receivers: toRoleActivity(counts.receivers),
        addresses: toRoleActivity(counts.addresses),
        activeRollups: counts.activeRollups,
      },
    };
  },
  { queryName: "statsGetAddressActivity", ttl: CACHE_TTL_SECONDS }
);

export const getAddressActivity = publicProcedure
  .meta({
    openapi: {
      method: "GET",
      path: buildStatsPath("address-activity"),
      tags: ["stats"],
      summary:
        "retrieves the active and the new addresses of the network in a time frame.",
    },
  })
  .input(inputSchema)
  .output(outputSchema)
  .query(({ ctx, input }) => getActivity({ ctx, input }));
