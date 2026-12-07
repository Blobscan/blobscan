import { Prisma } from "@blobscan/db";
import type { TimeFrame } from "@blobscan/zod";
import { timeFrameSchema, z } from "@blobscan/zod";

import type { TRPCContext } from "../../context";
import { publicProcedure } from "../../procedures";
import { cacheTRPCQuery, normalize } from "../../utils";
import { getTimeFrameStart } from "../address/helpers";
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
      addresses: roleActivitySchema.describe(
        "The addresses in either role."
      ),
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

type RoleCounts = {
  active_senders: number;
  active_receivers: number;
  active_addresses: number;
  new_senders: number;
  new_receivers: number;
  new_addresses: number;
  active_rollups: number;
};

type ActiveDays = {
  sender_days: number;
  receiver_days: number;
  address_days: number;
  senders: number;
  receivers: number;
  addresses: number;
};

// The roles of an address row. A self-sender is not a receiver.
const IS_SENDER = Prisma.sql`sent_total_transactions > 0`;
const IS_RECEIVER = Prisma.sql`received_total_transactions > self_total_transactions`;

/**
 * Returns the active and the new addresses of each role, and the active
 * rollups, for a time frame that is not `All`.
 *
 * An address is new in a role when it has no active row of that role before
 * the time frame: the daily rows before the day of the start, and for the
 * hourly rows, the hours of that day before the start. A daily time frame
 * starts at midnight, so the second part has no rows.
 */
async function getTimeFrameCounts(
  prisma: TRPCContext["prisma"],
  timeFrame: Exclude<TimeFrame, "All">
): Promise<RoleCounts> {
  const granularity = timeFrame === "1d" ? "hour" : "day";
  const source = Prisma.raw(
    granularity === "hour" ? "address_hourly_metrics" : "address_daily_metrics"
  );
  const start = getTimeFrameStart(timeFrame, granularity) as Date;
  // The midnight of the start. For a daily time frame, it is the start.
  const startDay = new Date(
    Date.UTC(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      start.getUTCDate()
    )
  );

  const earlierRows = (address: Prisma.Sql, role: Prisma.Sql) => Prisma.sql`(
    EXISTS (
      SELECT 1 FROM address_daily_metrics e
      WHERE e.address = ${address} AND e.period_start < ${startDay}::DATE
        AND ${role}
    )
    OR EXISTS (
      SELECT 1 FROM ${source} e
      WHERE e.address = ${address}
        AND e.period_start >= ${startDay}::TIMESTAMP
        AND e.period_start < ${start}::TIMESTAMP
        AND ${role}
    )
  )`;

  const anyRole = Prisma.sql`TRUE`;
  const fAddress = Prisma.sql`f.address`;

  const [row] = await prisma.$queryRaw<RoleCounts[]>`
    WITH frame AS (
      SELECT
        address,
        BOOL_OR(${IS_SENDER})    AS is_sender,
        BOOL_OR(${IS_RECEIVER})  AS is_receiver
      FROM ${source}
      WHERE period_start >= ${start}::TIMESTAMP
      GROUP BY address
    ),
    flagged AS (
      SELECT
        f.is_sender,
        f.is_receiver,
        a.rollup,
        f.is_sender
          AND NOT ${earlierRows(fAddress, IS_SENDER)}    AS is_new_sender,
        f.is_receiver
          AND NOT ${earlierRows(fAddress, IS_RECEIVER)}  AS is_new_receiver,
        NOT ${earlierRows(fAddress, anyRole)}            AS is_new_address
      FROM frame f
        JOIN address a ON a.address = f.address
    )
    SELECT
      COUNT(*) FILTER (WHERE is_sender)::INT                  AS active_senders,
      COUNT(*) FILTER (WHERE is_receiver)::INT                AS active_receivers,
      COUNT(*) FILTER (WHERE is_sender OR is_receiver)::INT   AS active_addresses,
      COUNT(*) FILTER (WHERE is_new_sender)::INT              AS new_senders,
      COUNT(*) FILTER (WHERE is_new_receiver)::INT            AS new_receivers,
      COUNT(*) FILTER (WHERE is_new_address
        AND (is_sender OR is_receiver))::INT                  AS new_addresses,
      COUNT(DISTINCT rollup) FILTER (WHERE is_sender)::INT    AS active_rollups
    FROM flagged
  `;

  return row as RoleCounts;
}

/**
 * Returns the active addresses of each role and the active rollups since the
 * start. Since the start, each active address is also new.
 *
 * The roles of each address come from address_all_time_metrics (the closed
 * days until aggregated_until) and from the daily rows after
 * aggregated_until, the same as the all-time row of the network metrics.
 */
async function getAllTimeCounts(
  prisma: TRPCContext["prisma"]
): Promise<RoleCounts> {
  const [row] = await prisma.$queryRaw<RoleCounts[]>`
    WITH aggregated AS (
      SELECT MAX(aggregated_until) AS until FROM address_all_time_metrics
    ),
    roles AS (
      SELECT
        r.address,
        SUM(r.sent_total_transactions) > 0 AS is_sender,
        SUM(r.received_total_transactions) > SUM(r.self_total_transactions)
          AS is_receiver
      FROM (
        SELECT address, sent_total_transactions, received_total_transactions,
          self_total_transactions
        FROM address_all_time_metrics

        UNION ALL

        SELECT d.address, d.sent_total_transactions,
          d.received_total_transactions, d.self_total_transactions
        FROM address_daily_metrics d
          CROSS JOIN aggregated g
        WHERE g.until IS NULL OR d.period_start > g.until
      ) r
      GROUP BY r.address
    )
    SELECT
      COUNT(*) FILTER (WHERE r.is_sender)::INT                   AS active_senders,
      COUNT(*) FILTER (WHERE r.is_receiver)::INT                 AS active_receivers,
      COUNT(*) FILTER (WHERE r.is_sender OR r.is_receiver)::INT  AS active_addresses,
      COUNT(*) FILTER (WHERE r.is_sender)::INT                   AS new_senders,
      COUNT(*) FILTER (WHERE r.is_receiver)::INT                 AS new_receivers,
      COUNT(*) FILTER (WHERE r.is_sender OR r.is_receiver)::INT  AS new_addresses,
      COUNT(DISTINCT a.rollup) FILTER (WHERE r.is_sender)::INT   AS active_rollups
    FROM roles r
      JOIN address a ON a.address = r.address
  `;

  return row as RoleCounts;
}

/**
 * Returns the active days of each role: the daily rows of the role, and the
 * addresses with at least one of these rows. The daily rows are read also
 * for the hourly time frame, so that the value is in days.
 */
async function getActiveDays(
  prisma: TRPCContext["prisma"],
  timeFrame: TimeFrame
): Promise<ActiveDays> {
  const start = getTimeFrameStart(timeFrame, "day");
  const where = start
    ? Prisma.sql`WHERE period_start >= ${start}::DATE`
    : Prisma.empty;

  const [row] = await prisma.$queryRaw<ActiveDays[]>`
    SELECT
      COUNT(*) FILTER (WHERE ${IS_SENDER})::INT                         AS sender_days,
      COUNT(*) FILTER (WHERE ${IS_RECEIVER})::INT                       AS receiver_days,
      COUNT(*) FILTER (WHERE ${IS_SENDER} OR ${IS_RECEIVER})::INT       AS address_days,
      COUNT(DISTINCT address) FILTER (WHERE ${IS_SENDER})::INT          AS senders,
      COUNT(DISTINCT address) FILTER (WHERE ${IS_RECEIVER})::INT        AS receivers,
      COUNT(DISTINCT address)
        FILTER (WHERE ${IS_SENDER} OR ${IS_RECEIVER})::INT              AS addresses
    FROM address_daily_metrics
    ${where}
  `;

  return row as ActiveDays;
}

function average(days: number, addresses: number) {
  return addresses ? days / addresses : 0;
}

function buildRoleActivity(
  uniqueActive: number,
  newAddresses: number,
  days: number,
  addresses: number
): RoleActivity {
  return {
    uniqueActive,
    new: newAddresses,
    avgActiveDays: average(days, addresses),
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
    const [counts, activeDays] = await Promise.all([
      timeFrame === "All"
        ? getAllTimeCounts(prisma)
        : getTimeFrameCounts(prisma, timeFrame),
      getActiveDays(prisma, timeFrame),
    ]);

    return {
      data: {
        timeFrame,
        senders: buildRoleActivity(
          counts.active_senders,
          counts.new_senders,
          activeDays.sender_days,
          activeDays.senders
        ),
        receivers: buildRoleActivity(
          counts.active_receivers,
          counts.new_receivers,
          activeDays.receiver_days,
          activeDays.receivers
        ),
        addresses: buildRoleActivity(
          counts.active_addresses,
          counts.new_addresses,
          activeDays.address_days,
          activeDays.addresses
        ),
        activeRollups: counts.active_rollups,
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
