import type { PrismaClient } from "@prisma/client";

import type { RpcCall } from "./transaction-rpc";
import { RpcDataError } from "./transaction-rpc";

const SECONDS_PER_HOUR = 3600;

export type BoundaryBlock = {
  number: number;
  hash: string;
  timestamp: number;
};

function hexNumber(value: unknown, name: string): number {
  if (typeof value !== "string" || !/^0x[0-9a-f]+$/i.test(value)) {
    throw new RpcDataError(`Invalid ${name}`);
  }
  const number = Number(BigInt(value));

  if (!Number.isSafeInteger(number)) {
    throw new RpcDataError(`Invalid ${name}`);
  }

  return number;
}

export async function getBlock(
  rpc: RpcCall,
  number: number | "latest"
): Promise<BoundaryBlock> {
  const raw = await rpc("eth_getBlockByNumber", [
    number === "latest" ? "latest" : `0x${number.toString(16)}`,
    false,
  ]);

  if (!raw || typeof raw !== "object") {
    throw new RpcDataError("RPC data is unavailable or invalid");
  }

  const block = raw as Record<string, unknown>;

  if (typeof block.hash !== "string" || !/^0x[0-9a-f]{64}$/i.test(block.hash)) {
    throw new RpcDataError("Invalid block hash");
  }

  return {
    number: hexNumber(block.number, "block number"),
    hash: block.hash.toLowerCase(),
    timestamp: hexNumber(block.timestamp, "block timestamp"),
  };
}

/**
 * Finds the last block before `time` (Unix seconds): the block whose timestamp
 * is before `time` and whose child's timestamp is at or after it. It starts at
 * `hint`, a block number near the answer, and narrows the range by
 * interpolation, so it needs a few requests when the blocks are regular.
 *
 * Returns undefined when `time` is at or before the first block.
 */
export async function findBoundaryBlock({
  rpc,
  time,
  hint,
  secondsPerBlock,
  latest,
}: {
  rpc: RpcCall;
  time: number;
  hint: number;
  secondsPerBlock: number;
  latest: BoundaryBlock;
}): Promise<BoundaryBlock | undefined> {
  if (time > latest.timestamp) {
    throw new Error("The latest block is before the boundary time");
  }

  let lo: BoundaryBlock | undefined;
  let hi: BoundaryBlock | undefined =
    latest.timestamp >= time ? latest : undefined;
  let n = Math.min(Math.max(hint, 0), latest.number);

  for (let probes = 0; probes < 64; probes++) {
    const block = n === latest.number ? latest : await getBlock(rpc, n);

    if (block.timestamp < time) {
      if (!lo || block.number > lo.number) lo = block;
    } else if (!hi || block.number < hi.number) {
      hi = block;
    }

    if (lo && hi && hi.number - lo.number === 1) return lo;

    if (!lo && hi && hi.number === 0) return undefined;

    if (lo && hi) {
      const share = (time - lo.timestamp) / (hi.timestamp - lo.timestamp);
      const step = Math.round(share * (hi.number - lo.number));

      n = lo.number + Math.min(Math.max(step, 1), hi.number - lo.number - 1);
    } else if (lo) {
      n = Math.min(
        lo.number +
          Math.max(1, Math.floor((time - lo.timestamp) / secondsPerBlock)),
        latest.number
      );
    } else {
      n = Math.max(
        hi!.number -
          Math.max(1, Math.ceil((hi!.timestamp - time + 1) / secondsPerBlock)),
        0
      );
    }
  }

  throw new Error(`Could not find the block before ${time}`);
}

/**
 * The boundary times of a range: every full UTC hour from `from` to `to`
 * (Unix seconds, both inclusive), and the fork activation times in it.
 */
export function getBoundaryTimes(
  from: number,
  to: number,
  forkActivationTimes: number[]
): number[] {
  const times = new Set<number>();

  for (
    let time = Math.ceil(from / SECONDS_PER_HOUR) * SECONDS_PER_HOUR;
    time <= to;
    time += SECONDS_PER_HOUR
  ) {
    times.add(time);
  }

  for (const time of forkActivationTimes) {
    if (time >= from && time <= to) times.add(time);
  }

  return [...times].sort((a, b) => a - b);
}

export async function backfillBlockTimeBoundaries({
  prisma,
  rpc,
  secondsPerBlock,
  forkActivationTimes,
  from,
  to,
  concurrency = 4,
  dryRun = false,
  log = console.log,
}: {
  prisma: PrismaClient;
  rpc: RpcCall;
  /** The usual time between two blocks. Only the first guess depends on it. */
  secondsPerBlock: number;
  forkActivationTimes: number[];
  /** Unix seconds. Default: the first hour of the oldest stored block. */
  from?: number;
  /** Unix seconds. Default: the last full hour that ended at least 1 hour ago. */
  to?: number;
  concurrency?: number;
  dryRun?: boolean;
  log?: (message: string) => void;
}) {
  try {
    if (from === undefined) {
      const first = await prisma.block.aggregate({ _min: { timestamp: true } });

      if (!first._min.timestamp) {
        log("There are no blocks. Nothing to do.");

        return { created: 0, existing: 0 };
      }

      from = Math.floor(first._min.timestamp.getTime() / 1000);
      from = Math.floor(from / SECONDS_PER_HOUR) * SECONDS_PER_HOUR;
    }

    to ??=
      Math.floor((Date.now() / 1000 - SECONDS_PER_HOUR) / SECONDS_PER_HOUR) *
      SECONDS_PER_HOUR;

    const times = getBoundaryTimes(from, to, forkActivationTimes);
    const existingRows = await prisma.blockTimeBoundary.findMany({
      where: {
        boundaryTime: { gte: new Date(from * 1000), lte: new Date(to * 1000) },
      },
      select: { boundaryTime: true },
    });
    const existing = new Set(
      existingRows.map(({ boundaryTime }) => boundaryTime.getTime() / 1000)
    );
    const missing = times.filter((time) => !existing.has(time));

    log(
      `${times.length} boundary times, ${existing.size} stored, ${missing.length} to find.`
    );

    if (!missing.length) return { created: 0, existing: existing.size };

    const latest = await getBlock(rpc, "latest");

    if (latest.timestamp < missing[missing.length - 1]!) {
      throw new Error("The node has no block after the last boundary time");
    }

    // One range of consecutive times for each worker. A worker starts each
    // search near the block of its previous time.
    const size = Math.ceil(missing.length / Math.max(1, concurrency));
    const ranges: number[][] = [];

    for (let i = 0; i < missing.length; i += size) {
      ranges.push(missing.slice(i, i + size));
    }

    let created = 0;
    let skipped = 0;
    const flush = async (rows: BoundaryBlockRow[]) => {
      if (!rows.length || dryRun) return;
      await prisma.blockTimeBoundary.createMany({
        data: rows,
        skipDuplicates: true,
      });
    };

    await Promise.all(
      ranges.map(async (range) => {
        let previous: BoundaryBlock | undefined;
        let pending: BoundaryBlockRow[] = [];
        let previousTime: number | undefined;

        for (const time of range) {
          const guess = previous
            ? previous.number +
              Math.round((time - previousTime!) / secondsPerBlock)
            : Math.round(
                latest.number - (latest.timestamp - time) / secondsPerBlock
              );
          const block = await findBoundaryBlock({
            rpc,
            time,
            hint: guess,
            secondsPerBlock,
            latest,
          });

          if (!block) {
            // The time is before the first block of the chain.
            skipped++;
            continue;
          }

          previous = block;
          previousTime = time;
          pending.push({
            boundaryTime: new Date(time * 1000),
            blockNumber: block.number,
            blockHash: block.hash,
            blockTimestamp: new Date(block.timestamp * 1000),
          });
          created++;

          if (pending.length >= 500) {
            await flush(pending);
            pending = [];
            log(`${dryRun ? "Found" : "Stored"}: ${created}`);
          }
        }

        await flush(pending);
      })
    );

    log(
      `Complete. ${created} boundaries ${dryRun ? "found" : "stored"}` +
        (skipped ? `, ${skipped} before the first block.` : ".")
    );

    return { created, existing: existing.size };
  } finally {
    await prisma.$disconnect();
  }
}

type BoundaryBlockRow = {
  boundaryTime: Date;
  blockNumber: number;
  blockHash: string;
  blockTimestamp: Date;
};
