import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const databaseUrl = process.env.TEST_DATABASE_URL;
const enabled = Boolean(databaseUrl);
const prisma = enabled
  ? new PrismaClient({ datasources: { db: { url: databaseUrl } } })
  : undefined;

// Blocks every 12 seconds from 2031-01-01 00:00:00 UTC, number n at BASE + 12n.
const BASE = Date.UTC(2031, 0, 1) / 1000;
const hashOf = (n: number) => `0x${n.toString(16).padStart(64, "0")}`;
const hours = [0, 1, 2, 3].map((h) => BASE + h * 3600);
let rpcUrl: string;
let requests = 0;

const server = createServer((req, res) => {
  void (async () => {
    let body = "";
    for await (const chunk of req) body += String(chunk);
    const { id, params } = JSON.parse(body) as { id: number; params: string[] };
    requests++;
    const n =
      params[0] === "latest"
        ? (3 * 3600) / 12 + 1000
        : Number(BigInt(params[0]!));
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        result: {
          number: `0x${n.toString(16)}`,
          hash: hashOf(n),
          timestamp: `0x${(BASE + 12 * n).toString(16)}`,
        },
      })
    );
  })();
});

before(async () => {
  if (!prisma) return;
  await prisma.blockTimeBoundary.deleteMany({
    where: { boundaryTime: { gte: new Date(hours[0]! * 1000 - 1) } },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  rpcUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  if (!prisma) return;
  await prisma.blockTimeBoundary.deleteMany({
    where: { boundaryTime: { gte: new Date(hours[0]! * 1000 - 1) } },
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.$disconnect();
});

async function run(...args: string[]) {
  try {
    return await promisify(execFile)(
      process.execPath,
      [
        "--import",
        "tsx",
        fileURLToPath(
          new URL("./backfill-block-time-boundaries.ts", import.meta.url)
        ),
        "--network",
        "mainnet",
        "--rpc-url",
        rpcUrl,
        ...args,
      ],
      {
        env: {
          ...process.env,
          DATABASE_URL: databaseUrl,
          DIRECT_URL: databaseUrl,
        },
      }
    );
  } catch (error) {
    throw new Error(String((error as { stderr?: string }).stderr));
  }
}

test(
  "CLI stores the boundary of each hour once",
  { skip: !enabled },
  async () => {
    const range = [
      "--from",
      new Date(hours[0]! * 1000).toISOString(),
      "--to",
      new Date(hours[3]! * 1000).toISOString(),
    ];

    await run(...range, "--dry-run");
    assert.equal(
      await prisma!.blockTimeBoundary.count({
        where: { boundaryTime: { gte: new Date(hours[0]! * 1000) } },
      }),
      0
    );

    await run(...range, "--concurrency", "2");
    const rows = await prisma!.blockTimeBoundary.findMany({
      where: { boundaryTime: { gte: new Date(hours[0]! * 1000) } },
      orderBy: { boundaryTime: "asc" },
    });

    // The first hour starts at the first block: nothing is before it.
    assert.equal(rows.length, 3);
    rows.forEach((row, i) => {
      // The block before the hour: hour h starts at block 300 * h.
      const expected = 300 * (i + 1) - 1;
      assert.equal(row.blockNumber, expected);
      assert.equal(row.blockHash, hashOf(expected));
      assert.equal(row.blockTimestamp.getTime() / 1000, BASE + 12 * expected);
    });

    requests = 0;
    await run(
      "--from",
      new Date(hours[1]! * 1000).toISOString(),
      ...range.slice(2)
    );
    assert.equal(requests, 0, "stored boundaries are not searched again");
  }
);
