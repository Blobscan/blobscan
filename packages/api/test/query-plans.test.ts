import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { BlobscanPrismaClient } from "@blobscan/db";
import {
  createComputedFieldsExtension,
  ethUsdPriceExtension,
  helpersExtension,
  upsertManyExtension,
} from "@blobscan/db/prisma/extensions";

import type { TRPCContext } from "../src/context";
import { createBlobCaller } from "./blob/caller";
import { createBlockCaller } from "./block/caller";
import { createTestContext } from "./helpers";
import { createTransactionCaller } from "./tx/caller";

/**
 * The lookups by id must read only the rows of that id. v1.53.0's
 * `GET /blobs/{id}` counted the transactions of a blob with a subquery that
 * grouped the whole `blobs_on_transactions` table: fine on the test fixtures,
 * ten minutes a request on mainnet.
 *
 * This test runs each lookup, captures the SQL that Prisma sends, and
 * EXPLAINs it as if the tables were large. On the small test tables, reading a
 * whole table costs the planner less than one index lookup, so it would pick
 * full scans that it never picks on mainnet. With pages almost free and rows
 * expensive, the cost of a plan follows the rows it touches, as on a large
 * database, and sequential scans, hash joins and merge joins are off. A scan
 * of a large table that still has no index condition reads the whole table,
 * whatever its size.
 */

const LARGE_TABLES = new Set([
  "address",
  "blob",
  "blob_data_storage_reference",
  "blobs_on_transactions",
  "block",
  "transaction",
]);

const PLANNER_SETTINGS = [
  "SET LOCAL enable_seqscan = off",
  "SET LOCAL enable_hashjoin = off",
  "SET LOCAL enable_mergejoin = off",
  "SET LOCAL seq_page_cost = 0.001",
  "SET LOCAL random_page_cost = 0.001",
  "SET LOCAL cpu_tuple_cost = 1",
  "SET LOCAL cpu_index_tuple_cost = 1",
];

const FULL_SCAN_NODES = new Set(["Seq Scan", "Index Scan", "Index Only Scan"]);

type CapturedQuery = { query: string; params: unknown[] };

type PlanNode = {
  "Node Type": string;
  "Relation Name"?: string;
  "Index Cond"?: string;
  Plans?: PlanNode[];
};

function findFullScans(node: PlanNode, scans: string[] = []): string[] {
  const relation = node["Relation Name"];

  if (
    relation &&
    LARGE_TABLES.has(relation) &&
    FULL_SCAN_NODES.has(node["Node Type"]) &&
    !node["Index Cond"]
  ) {
    scans.push(`${node["Node Type"]} on ${relation}`);
  }

  for (const child of node.Plans ?? []) {
    findFullScans(child, scans);
  }

  return scans;
}

/**
 * Replaces `$1`, `$2`... with SQL literals. Untyped literals take their type
 * from the column they are compared with, as bound parameters do.
 */
function inlineParams({ query, params }: CapturedQuery): string {
  const literal = (value: unknown): string => {
    if (value === null || value === undefined) return "NULL";
    if (typeof value === "number" || typeof value === "boolean") {
      return String(value);
    }
    if (Array.isArray(value)) {
      return `'{${value.map((v) => String(v)).join(",")}}'`;
    }

    return `'${String(value).replace(/'/g, "''")}'`;
  };

  return query.replace(/\$(\d+)\b/g, (_, index: string) =>
    literal(params[Number(index) - 1])
  );
}

describe("query plans of the lookups by id", () => {
  const base = new PrismaClient({
    log: [{ emit: "event", level: "query" }],
  });
  let captured: CapturedQuery[] = [];
  let ctx: TRPCContext;

  base.$on("query", (event) => {
    if (/^\s*(SELECT|WITH)\b/i.test(event.query)) {
      captured.push({
        query: event.query,
        params: JSON.parse(event.params) as unknown[],
      });
    }
  });

  beforeAll(async () => {
    const prisma = base
      .$extends(helpersExtension)
      .$extends(createComputedFieldsExtension())
      .$extends(ethUsdPriceExtension)
      .$extends(upsertManyExtension) as unknown as BlobscanPrismaClient;

    ctx = { ...(await createTestContext()), prisma };
  });

  afterAll(async () => {
    await base.$disconnect();
  });

  async function fullScansOf(run: () => Promise<unknown>) {
    captured = [];
    await run();

    expect(captured.length).toBeGreaterThan(0);

    // The fixtures are recreated before each test: fresh statistics keep the
    // plans the same from run to run.
    await base.$executeRawUnsafe(
      `ANALYZE ${[...LARGE_TABLES, "transaction_fork"].join(", ")}`
    );

    const scans: string[] = [];

    for (const query of captured) {
      const rows = await base.$transaction(async (tx) => {
        for (const setting of PLANNER_SETTINGS) {
          await tx.$executeRawUnsafe(setting);
        }

        return tx.$queryRawUnsafe<{ "QUERY PLAN": { Plan: PlanNode }[] }[]>(
          `EXPLAIN (FORMAT JSON) ${inlineParams(query)}`
        );
      });
      const plan = rows[0]?.["QUERY PLAN"][0]?.Plan;

      if (!plan) {
        throw new Error(`No plan for: ${query.query}`);
      }

      for (const scan of findFullScans(plan)) {
        scans.push(`${scan}\n  in: ${query.query.slice(0, 300)}`);
      }
    }

    return scans;
  }

  it.each([
    ["blob.getByBlobId by versioned hash", { id: "blobHash004" }],
    ["blob.getByBlobId by commitment", { id: "commitment004" }],
    [
      "blob.getByBlobId with expands",
      { id: "blobHash001", expand: "block,transaction" },
    ],
  ])("%s", async (_, input) => {
    const blobCaller = createBlobCaller(ctx);

    expect(await fullScansOf(() => blobCaller.getByBlobId(input))).toEqual([]);
  });

  it("blob.getByBlobIdV2", async () => {
    const blobCaller = createBlobCaller(ctx);

    expect(
      await fullScansOf(() =>
        blobCaller.getByBlobIdV2({
          id: "blobHash001",
          ps: 5,
          expand: "transaction",
        })
      )
    ).toEqual([]);
  });

  it("blob.getTransactionsByBlobId with count", async () => {
    const blobCaller = createBlobCaller(ctx);

    expect(
      await fullScansOf(() =>
        blobCaller.getTransactionsByBlobId({
          id: "blobHash001",
          ps: 5,
          count: true,
        })
      )
    ).toEqual([]);
  });

  it.each([
    [
      "by hash",
      "0x00903f147f44929cdb385b595b2e745566fe50658362b4e3821fa52b5ebe8f06",
    ],
    ["by number", "1002"],
  ])("block.getByBlockId %s", async (_, id) => {
    const blockCaller = createBlockCaller(ctx);

    expect(
      await fullScansOf(() =>
        blockCaller.getByBlockId({ id, expand: "transaction,blob" })
      )
    ).toEqual([]);
  });

  it("tx.getByHash", async () => {
    const txCaller = createTransactionCaller(ctx);

    expect(
      await fullScansOf(() =>
        txCaller.getByHash({ hash: "txHash001", expand: "block,blob" })
      )
    ).toEqual([]);
  });
});
