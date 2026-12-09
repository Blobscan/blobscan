import { TRPCError } from "@trpc/server";

import dayjs from "@blobscan/dayjs";
import { Prisma } from "@blobscan/db";
import { metricsGranularitySchema, z } from "@blobscan/zod";

import type { TRPCContext } from "../../context";
import { publicProcedure } from "../../procedures";
import {
  getPeriodStart,
  getTimeFrameGranularities,
  getTimeFrameStart,
} from "../../time-frames";
import { cacheTRPCQuery, normalize } from "../../utils";
import { includeCurrentPeriodSchema } from "../../zod-schemas";
import type { AddressGranularity, Role } from "./helpers";
import {
  ROLES,
  addressInputSchema,
  decimalToBigInt,
  getAddressGranularity,
  getAddressMetricsModel,
  getCurrentPeriodStart,
  getNetworkMetricsModel,
  getRoleTotals,
  NETWORK_WIDE_FILTER,
} from "./helpers";

// The cache keeps a result for 60 seconds. Dagster updates the address
// metrics every 10 minutes, thus a cached result is at most 60 seconds older
// than the database.
const CACHE_TTL_SECONDS = 60;

const inputSchema = addressInputSchema.extend({
  timeFrame: addressInputSchema.shape.timeFrame.describe(
    "The time frame of the metrics. Without `granularity`, the periods are hours for `1d` and `7d`, and days for the other time frames."
  ),
  granularity: metricsGranularitySchema
    .optional()
    .describe(
      "The length of each period. Each time frame allows only some granularities, the same as `/stats/timeseries` without `categories` and `rollups`: `hour` for `1d`; `hour` and `day` for `7d` and `15d`; `hour`, `day` and `week` for `30d`; `day` and `week` for `90d` and `180d`; `day`, `week` and `month` for `365d`; and `day`, `week`, `month` and `year` for `All`. The default is hours for `1d` and `7d`, and days for the other time frames."
    ),
  includeCurrentPeriod: includeCurrentPeriodSchema.describe(
    "Include the current period, which is not complete yet. Its values are partial, it is the last timestamp, and the response gives its timestamp in `currentPeriod`."
  ),
});

type Input = z.output<typeof inputSchema>;

/** The input with the granularity that the timeseries uses. */
type ResolvedInput = Input & { granularity: AddressGranularity };

/**
 * Returns the granularity of the input, or the default granularity of the
 * time frame. Throws when the time frame does not allow the granularity.
 */
function resolveGranularity({
  timeFrame,
  granularity,
}: Input): AddressGranularity {
  if (!granularity) {
    return getAddressGranularity(timeFrame);
  }

  const { options } = getTimeFrameGranularities(timeFrame, {
    isCategorized: false,
  });

  if (!options.includes(granularity)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Granularity "${granularity}" is not allowed for time frame "${timeFrame}". Allowed granularities: ${options.join(
        ", "
      )}`,
    });
  }

  return granularity;
}

/**
 * Returns the start of the first period of the time frame. A week, a month
 * or a year can start before the time frame. Then the first period is the
 * next one, the same as in stats.getTimeseries. Returns undefined for `All`.
 */
function getFirstPeriodStart(
  timeFrame: Input["timeFrame"],
  granularity: AddressGranularity
) {
  const start = getTimeFrameStart(timeFrame, granularity);

  if (!start) {
    return undefined;
  }

  const periodStart = getPeriodStart(start, granularity);

  return (
    periodStart.isBefore(start) ? periodStart.add(1, granularity) : periodStart
  ).toDate();
}

const roleSeriesSchema = z.object({
  totalTransactions: z.number().int().array(),
  totalBlobs: z.number().int().array(),
  totalBlobUsageSize: z.bigint().array(),
  totalBlobBaseFee: z.bigint().array(),
  totalBlobAsCalldataFee: z.bigint().array(),
  totalBlobBaseFeeUsd: z.number().nullable().array(),
  totalBlobAsCalldataFeeUsd: z.number().nullable().array(),
  totalUsdPricedTransactions: z.number().int().array(),
});

type RoleSeries = z.input<typeof roleSeriesSchema>;

const outputSchema = z
  .object({
    data: z.object({
      granularity: metricsGranularitySchema.describe(
        "The length of each period. Each timestamp is the start of a period."
      ),
      timestamps: z
        .date()
        .array()
        .describe(
          "The start of each period, with no gaps. With `includeCurrentPeriod`, the last one is the current period, and its values are partial."
        ),
      sent: roleSeriesSchema,
      received: roleSeriesSchema,
      selfTotalTransactions: z
        .number()
        .int()
        .array()
        .describe(
          "The self-sends (from = to) in each period. They are also in the sent and the received totals."
        ),
      selfTotalBlobs: z
        .number()
        .int()
        .array()
        .describe(
          "The blobs of the self-sends in each period. They are also in the sent and the received totals."
        ),
      network: z
        .object({
          totalBlobs: z.number().int().array(),
          totalBlobBaseFee: z.bigint().array(),
          totalBlobGasUsed: z.bigint().array(),
        })
        .describe("The totals of all addresses in each period."),
      updatedAt: z.date().nullable(),
      currentPeriod: z
        .object({
          timestamp: z.date(),
          updatedAt: z.date().optional(),
        })
        .optional()
        .describe(
          "The current period, when `includeCurrentPeriod` is set. It is the last timestamp, and its values are partial. `updatedAt` is the time of the last update of its values, when the address has data in it."
        ),
    }),
  })
  .transform(normalize);

type Output = z.input<typeof outputSchema>;

function createRoleSeries(): RoleSeries {
  return {
    totalTransactions: [],
    totalBlobs: [],
    totalBlobUsageSize: [],
    totalBlobBaseFee: [],
    totalBlobAsCalldataFee: [],
    totalBlobBaseFeeUsd: [],
    totalBlobAsCalldataFeeUsd: [],
    totalUsdPricedTransactions: [],
  };
}

/** Returns the start of each period from `start` to `end`, both included. */
export function buildTimestamps(
  start: Date,
  end: Date,
  granularity: AddressGranularity
) {
  const timestamps: Date[] = [];

  for (let t = dayjs(start).utc(); !t.isAfter(end); t = t.add(1, granularity)) {
    timestamps.push(t.toDate());
  }

  return timestamps;
}

/** The Prisma filter of the period starts, both limits included. */
type PeriodStartRange = { gte?: Date; lte: Date };

async function findAddressRows(
  prisma: TRPCContext["prisma"],
  address: string,
  granularity: AddressGranularity,
  periodStart: PeriodStartRange
) {
  return getAddressMetricsModel(prisma, granularity).findMany({
    where: { address, periodStart },
    orderBy: { periodStart: "asc" },
  });
}

async function findNetworkRows(
  prisma: TRPCContext["prisma"],
  granularity: AddressGranularity,
  periodStart: Required<PeriodStartRange>
) {
  return getNetworkMetricsModel(prisma, granularity).findMany({
    select: {
      periodStart: true,
      totalBlobs: true,
      totalBlobBaseFee: true,
      totalBlobGasUsed: true,
    },
    where: {
      ...NETWORK_WIDE_FILTER,
      periodStart,
    },
  });
}

const getAddressTimeseries = cacheTRPCQuery(
  async ({
    ctx: { prisma },
    input,
  }: {
    ctx: TRPCContext;
    input: ResolvedInput;
  }): Promise<Output> => {
    const { address, timeFrame, granularity, includeCurrentPeriod } = input;
    const timeFrameStart = getFirstPeriodStart(timeFrame, granularity);
    const currentPeriodStart = getCurrentPeriodStart(granularity);
    // Without the current period, the timeseries stops at the last closed
    // period.
    const end = includeCurrentPeriod
      ? currentPeriodStart
      : dayjs(currentPeriodStart).utc().subtract(1, granularity).toDate();
    const rows = await findAddressRows(prisma, address, granularity, {
      gte: timeFrameStart,
      lte: end,
    });

    // For `All`, the timeseries starts at the first period of the address,
    // not at the first period of the chain. With no rows, the start is after
    // the end, thus the timeseries is empty.
    const start = timeFrameStart ?? rows[0]?.periodStart ?? currentPeriodStart;
    const timestamps = buildTimestamps(start, end, granularity);
    const networkRows = await findNetworkRows(prisma, granularity, {
      gte: start,
      lte: end,
    });

    const rowsByTime = new Map(rows.map((r) => [r.periodStart.getTime(), r]));
    const networkByTime = new Map(
      networkRows.map((r) => [r.periodStart.getTime(), r])
    );

    const series: Record<Role, RoleSeries> = {
      sent: createRoleSeries(),
      received: createRoleSeries(),
    };
    const selfTotalTransactions: number[] = [];
    const selfTotalBlobs: number[] = [];
    const network = {
      totalBlobs: [] as number[],
      totalBlobBaseFee: [] as bigint[],
      totalBlobGasUsed: [] as bigint[],
    };
    let updatedAt: Date | null = null;

    for (const timestamp of timestamps) {
      const row = rowsByTime.get(timestamp.getTime());

      for (const role of ROLES) {
        const totals = getRoleTotals(row, role);
        const roleSeries = series[role];

        roleSeries.totalTransactions.push(totals.totalTransactions);
        roleSeries.totalBlobs.push(totals.totalBlobs);
        roleSeries.totalBlobUsageSize.push(totals.totalBlobUsageSize);
        roleSeries.totalBlobBaseFee.push(
          decimalToBigInt(totals.totalBlobBaseFee)
        );
        roleSeries.totalBlobAsCalldataFee.push(
          decimalToBigInt(totals.totalBlobAsCalldataFee)
        );
        roleSeries.totalBlobBaseFeeUsd.push(totals.totalBlobBaseFeeUsd);
        roleSeries.totalBlobAsCalldataFeeUsd.push(
          totals.totalBlobAsCalldataFeeUsd
        );
        roleSeries.totalUsdPricedTransactions.push(
          totals.totalUsdPricedTransactions
        );
      }

      selfTotalTransactions.push(row?.selfTotalTransactions ?? 0);
      selfTotalBlobs.push(row?.selfTotalBlobs ?? 0);

      if (row && (!updatedAt || row.updatedAt > updatedAt)) {
        updatedAt = row.updatedAt;
      }

      const networkRow = networkByTime.get(timestamp.getTime());

      network.totalBlobs.push(networkRow?.totalBlobs ?? 0);
      network.totalBlobBaseFee.push(
        decimalToBigInt(new Prisma.Decimal(networkRow?.totalBlobBaseFee ?? 0))
      );
      network.totalBlobGasUsed.push(
        decimalToBigInt(new Prisma.Decimal(networkRow?.totalBlobGasUsed ?? 0))
      );
    }

    return {
      data: {
        granularity,
        timestamps,
        sent: series.sent,
        received: series.received,
        selfTotalTransactions,
        selfTotalBlobs,
        network,
        updatedAt,
        currentPeriod: includeCurrentPeriod
          ? {
              timestamp: currentPeriodStart,
              updatedAt: rowsByTime.get(currentPeriodStart.getTime())
                ?.updatedAt,
            }
          : undefined,
      },
    };
  },
  { queryName: "addressGetTimeseries", ttl: CACHE_TTL_SECONDS }
);

export const getTimeseries = publicProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/addresses/{address}/stats/timeseries",
      tags: ["addresses"],
      summary:
        "retrieves the metrics of an address as sender and as receiver in each period of a time frame.",
    },
  })
  .input(inputSchema)
  .output(outputSchema)
  .query(({ ctx, input }) =>
    getAddressTimeseries({
      ctx,
      // The granularity is in the cache key, so the granularities do not
      // share cache entries.
      input: { ...input, granularity: resolveGranularity(input) },
    })
  );
