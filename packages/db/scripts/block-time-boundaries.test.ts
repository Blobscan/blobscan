import type { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  backfillBlockTimeBoundaries,
  findBoundaryBlock,
  getBoundaryTimes,
} from "./block-time-boundaries";
import type { RpcCall } from "./transaction-rpc";

const HOUR = 3600;
const START = 1_700_000_000 - (1_700_000_000 % HOUR);

// A chain with a block every 12 seconds, except that every 7th slot is missed
// and there is a gap of 40 minutes.
function createChain() {
  const blocks: { number: number; timestamp: number }[] = [];
  let timestamp = START - 5 * HOUR;

  for (let slot = 0; timestamp < START + 30 * HOUR; slot++) {
    timestamp += 12;
    if (slot % 7 === 3) continue;
    if (timestamp > START + 10 * HOUR && timestamp < START + 10 * HOUR + 2400)
      continue;
    blocks.push({ number: blocks.length, timestamp });
  }

  let requests = 0;
  const rpc: RpcCall = async (method, params) => {
    assert.equal(method, "eth_getBlockByNumber");
    requests++;
    const [tag] = params as [string, boolean];
    const block =
      tag === "latest"
        ? blocks[blocks.length - 1]!
        : blocks[Number(BigInt(tag))];

    if (!block) return null;

    return {
      number: `0x${block.number.toString(16)}`,
      hash: `0x${block.number.toString(16).padStart(64, "0")}`,
      timestamp: `0x${block.timestamp.toString(16)}`,
    };
  };

  return { blocks, rpc, requests: () => requests };
}

function expectedBoundary(
  blocks: { number: number; timestamp: number }[],
  time: number
) {
  return [...blocks].reverse().find((block) => block.timestamp < time);
}

test("finds the last block before each hour, with gaps and missed slots", async () => {
  const { blocks, rpc } = createChain();
  const latest = await (async () => {
    const block = blocks[blocks.length - 1]!;

    return {
      number: block.number,
      timestamp: block.timestamp,
      hash: `0x${block.number.toString(16).padStart(64, "0")}`,
    };
  })();

  for (const time of getBoundaryTimes(
    START - 4 * HOUR,
    START + 28 * HOUR,
    []
  )) {
    for (const hint of [0, 500, 3000, latest.number]) {
      const found = await findBoundaryBlock({
        rpc,
        time,
        hint,
        secondsPerBlock: 12,
        latest,
      });

      assert.equal(found?.number, expectedBoundary(blocks, time)?.number);
    }
  }
});

test("returns nothing for a time before the first block", async () => {
  const { blocks, rpc } = createChain();
  const last = blocks[blocks.length - 1]!;
  const found = await findBoundaryBlock({
    rpc,
    time: blocks[0]!.timestamp,
    hint: 100,
    secondsPerBlock: 12,
    latest: {
      number: last.number,
      timestamp: last.timestamp,
      hash: `0x${last.number.toString(16).padStart(64, "0")}`,
    },
  });

  assert.equal(found, undefined);
});

test("finds a boundary with few requests when the blocks are regular", async () => {
  const { blocks, rpc, requests } = createChain();
  const last = blocks[blocks.length - 1]!;
  const before = requests();

  await findBoundaryBlock({
    rpc,
    time: START + 5 * HOUR,
    hint: Math.round((START + 5 * HOUR - blocks[0]!.timestamp) / 12),
    secondsPerBlock: 12,
    latest: {
      number: last.number,
      timestamp: last.timestamp,
      hash: `0x${last.number.toString(16).padStart(64, "0")}`,
    },
  });

  assert.ok(requests() - before <= 8, `${requests() - before} requests`);
});

test("gives the full hours and the fork activation times of a range", () => {
  const fork = START + HOUR + 1234;

  assert.deepEqual(getBoundaryTimes(START + 10, START + 3 * HOUR, [fork, 5]), [
    START + HOUR,
    fork,
    START + 2 * HOUR,
    START + 3 * HOUR,
  ]);
  assert.deepEqual(getBoundaryTimes(START, START, []), [START]);
});

test("stores the missing boundaries and keeps the stored ones", async () => {
  const { blocks, rpc } = createChain();
  const stored = new Map<number, { blockNumber: number }>([
    [START + 2 * HOUR, { blockNumber: 1 }],
  ]);
  const created: { boundaryTime: Date; blockNumber: number }[] = [];
  let disconnected = false;
  const prisma = {
    block: {
      aggregate: async () => ({
        _min: { timestamp: new Date((START + 1) * 1000) },
      }),
    },
    blockTimeBoundary: {
      findMany: async () =>
        [...stored.keys()].map((time) => ({
          boundaryTime: new Date(time * 1000),
        })),
      createMany: async ({
        data,
      }: {
        data: { boundaryTime: Date; blockNumber: number }[];
      }) => {
        created.push(...data);
      },
    },
    $disconnect: async () => {
      disconnected = true;
    },
  } as unknown as PrismaClient;

  await backfillBlockTimeBoundaries({
    prisma,
    rpc,
    secondsPerBlock: 12,
    forkActivationTimes: [START + 3 * HOUR + 600],
    to: START + 6 * HOUR,
    concurrency: 3,
    log: () => undefined,
  });

  const times = created.map(
    ({ boundaryTime }) => boundaryTime.getTime() / 1000
  );

  assert.deepEqual(
    [...times].sort((a, b) => a - b),
    [
      START,
      START + HOUR,
      START + 3 * HOUR,
      START + 3 * HOUR + 600,
      START + 4 * HOUR,
      START + 5 * HOUR,
      START + 6 * HOUR,
    ]
  );
  for (const row of created) {
    assert.equal(
      row.blockNumber,
      expectedBoundary(blocks, row.boundaryTime.getTime() / 1000)?.number
    );
  }
  assert.ok(disconnected);
});

test("writes nothing in a dry run", async () => {
  const { rpc } = createChain();
  let writes = 0;
  const prisma = {
    block: {
      aggregate: async () => ({ _min: { timestamp: new Date(START * 1000) } }),
    },
    blockTimeBoundary: {
      findMany: async () => [],
      createMany: async () => {
        writes++;
      },
    },
    $disconnect: async () => undefined,
  } as unknown as PrismaClient;
  const result = await backfillBlockTimeBoundaries({
    prisma,
    rpc,
    secondsPerBlock: 12,
    forkActivationTimes: [],
    to: START + 2 * HOUR,
    dryRun: true,
    log: () => undefined,
  });

  assert.equal(result.created, 3);
  assert.equal(writes, 0);
});

test("fails when the node is behind the last boundary time", async () => {
  const { rpc } = createChain();
  const prisma = {
    block: {
      aggregate: async () => ({ _min: { timestamp: new Date(START * 1000) } }),
    },
    blockTimeBoundary: { findMany: async () => [] },
    $disconnect: async () => undefined,
  } as unknown as PrismaClient;

  await assert.rejects(
    backfillBlockTimeBoundaries({
      prisma,
      rpc,
      secondsPerBlock: 12,
      forkActivationTimes: [],
      to: START + 100 * HOUR,
      log: () => undefined,
    }),
    /no block after/
  );
});
