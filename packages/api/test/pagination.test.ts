import { createServer } from "node:http";
import type { Server } from "node:http";
import {
  createOpenApiHttpHandler,
  generateOpenApiDocument,
} from "trpc-to-openapi";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import "../../../apps/rest-api-server/src/bigint";
import { fixtures } from "@blobscan/test";

import type { TRPCContext } from "../src";
import { createAppRouter, openApiOverride } from "../src";
import { createTestContext } from "./helpers";
import { aggregateMetrics } from "./metrics";

const router = createAppRouter();

describe("cursor pagination", () => {
  let ctx: TRPCContext;
  let caller: ReturnType<typeof router.createCaller>;

  beforeAll(async () => {
    ctx = await createTestContext();
    caller = router.createCaller(ctx);
  });

  it.each(["blob", "block", "tx"] as const)(
    "does not query the opposite page for %s cursors",
    async (resource) => {
      const model = {
        blob: ctx.prisma.blobsOnTransactions,
        block: ctx.prisma.block,
        tx: ctx.prisma.transaction,
      }[resource];
      const findFirst = vi.spyOn(model, "findFirst");
      try {
        const getPage = caller[resource].getAllByCursor;
        const first = await getPage({ ps: 1 });
        const second = await getPage({
          ps: 1,
          cursor: first.pagination.nextCursor!,
        });
        const previous = await getPage({
          ps: 1,
          cursor: second.pagination.previousCursor!,
        });
        expect(previous).toEqual(first);
        expect(findFirst).not.toHaveBeenCalled();
      } finally {
        findFirst.mockRestore();
      }
    }
  );

  it("encodes only the cursor position and navigation state", async () => {
    const { pagination } = await caller.tx.getAllByCursor({ ps: 1 });
    const token = JSON.parse(
      Buffer.from(pagination.nextCursor!, "base64url").toString()
    );
    expect(token).toEqual({
      version: 1,
      direction: "next",
      position: expect.any(Array),
      inclusive: false,
    });
  });

  it("rejects a cursor with incompatible sort fields", async () => {
    const { pagination } = await caller.block.getAllByCursor({ ps: 1 });
    await expect(
      caller.tx.getAllByCursor({ cursor: pagination.nextCursor! })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      caller.blob.getAllByCursor({ cursor: pagination.nextCursor! })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it.each([
    ["asc", true],
    ["desc", true],
    ["asc", false],
    ["desc", false],
  ] as const)(
    "handles null transaction indexes and equal sort values in %s order (all null: %s)",
    async (sort, allNull) => {
      await ctx.prisma.transaction.updateMany({
        where: allNull ? {} : { index: 0 },
        data: { index: null },
      });
      const { transactions: expected } = await caller.tx.getAllByCursor({
        sort,
        ps: 100,
      });
      const hashes: string[] = [];
      const pages = [];
      let cursor: string | undefined;
      do {
        const page = await caller.tx.getAllByCursor({ sort, ps: 1, cursor });
        pages.push(page);
        hashes.push(...page.transactions.map(({ hash }) => hash));
        cursor = page.pagination.nextCursor ?? undefined;
        expect(pages.length).toBeLessThan(100);
      } while (cursor);
      expect(hashes).toEqual(expected.map(({ hash }) => hash));
      let page = pages.at(-1)!;
      for (let i = pages.length - 2; i >= 0; i--) {
        page = await caller.tx.getAllByCursor({
          sort,
          ps: 1,
          cursor: page.pagination.previousCursor!,
        });
        expect(page.transactions).toEqual(pages[i]!.transactions);
      }
    }
  );

  it("continues after the cursor record is removed", async () => {
    const { transactions: expected } = await caller.tx.getAllByCursor({
      ps: 100,
    });
    const first = await caller.tx.getAllByCursor({ ps: 1 });
    const hash = first.transactions[0]!.hash;
    await ctx.prisma.$transaction([
      ctx.prisma.blobsOnTransactions.deleteMany({ where: { txHash: hash } }),
      ctx.prisma.transactionFork.deleteMany({ where: { hash } }),
      ctx.prisma.transaction.delete({ where: { hash } }),
    ]);
    const next = await caller.tx.getAllByCursor({
      ps: 100,
      cursor: first.pagination.nextCursor!,
    });
    expect(next.transactions.map(({ hash }) => hash)).toEqual(
      expected.slice(1).map(({ hash }) => hash)
    );
  });

  it("does not repeat records when a newer record is added", async () => {
    const first = await caller.block.getAllByCursor({ ps: 2 });
    const { blocks: expected } = await caller.block.getAllByCursor({ ps: 100 });
    await ctx.prisma.block.create({
      data: {
        ...fixtures.blocks[0]!,
        hash: "newBlock",
        number: 9999,
        slot: 9999,
        timestamp: new Date("2024-01-01"),
      },
    });
    await ctx.prisma.transaction.create({
      data: {
        ...fixtures.txs[0]!,
        hash: "newTx",
        blockHash: "newBlock",
        blockNumber: 9999,
        blockTimestamp: new Date("2024-01-01"),
      },
    });
    const next = await caller.block.getAllByCursor({
      ps: 100,
      cursor: first.pagination.nextCursor!,
    });
    expect(next.blocks.map(({ hash }) => hash)).toEqual(
      expected.slice(2).map(({ hash }) => hash)
    );
    expect((await caller.block.getAllByCursor({ ps: 1 })).blocks[0]!.hash).toBe(
      "newBlock"
    );
  });

  it("returns a recovery cursor when the remaining records are removed", async () => {
    const { blocks } = await caller.block.getAllByCursor({ ps: 100 });
    const first = await caller.block.getAllByCursor({ ps: blocks.length - 1 });
    const last = blocks.at(-1)!;
    await ctx.prisma.$transaction([
      ctx.prisma.blobsOnTransactions.deleteMany({
        where: { blockHash: last.hash },
      }),
      ctx.prisma.transactionFork.deleteMany({
        where: { blockHash: last.hash },
      }),
      ctx.prisma.transaction.deleteMany({ where: { blockHash: last.hash } }),
      ctx.prisma.block.delete({ where: { hash: last.hash } }),
    ]);
    const empty = await caller.block.getAllByCursor({
      ps: 2,
      cursor: first.pagination.nextCursor!,
    });
    expect(empty.blocks).toEqual([]);
    expect(empty.pagination.nextCursor).toBeNull();
    expect(empty.pagination.previousCursor).not.toBeNull();
    const previous = await caller.block.getAllByCursor({
      ps: 2,
      cursor: empty.pagination.previousCursor!,
    });
    expect(previous.blocks.map(({ hash }) => hash)).toEqual(
      blocks.slice(-3, -1).map(({ hash }) => hash)
    );
  });

  it("rejects an unsupported token version or incorrect sort values", async () => {
    const { pagination } = await caller.tx.getAllByCursor({ ps: 1 });
    const token = JSON.parse(
      Buffer.from(pagination.nextCursor!, "base64url").toString()
    );
    for (const change of [
      { version: 2 },
      { position: ["invalid-date", 1, "hash"] },
      { position: [] },
      { direction: "invalid" },
    ]) {
      const cursor = Buffer.from(
        JSON.stringify({ ...token, ...change })
      ).toString("base64url");
      await expect(caller.tx.getAllByCursor({ cursor })).rejects.toMatchObject({
        code: "BAD_REQUEST",
      });
    }
  });

  describe("when calling the REST routes", () => {
    let server: Server;
    let baseUrl: string;

    beforeAll(async () => {
      const handler = createOpenApiHttpHandler({
        router,
        createContext: () => ctx,
        options: { override: openApiOverride },
      });
      server = createServer((req, res) => {
        void handler(req, res);
      });
      await new Promise<void>((resolve) =>
        server.listen(0, "127.0.0.1", resolve)
      );
      const address = server.address();
      if (!address || typeof address === "string")
        throw new Error("Missing server address");
      baseUrl = `http://127.0.0.1:${address.port}`;
    });

    afterAll(async () => {
      if (!server) return;
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve()))
      );
    });

    it("should document cursors and bounded page sizes", () => {
      const document = generateOpenApiDocument(router, {
        title: "Pagination test",
        version: "1.0.0",
        baseUrl,
        options: { override: openApiOverride },
      });
      for (const path of [
        "/v2/blocks",
        "/v2/transactions",
        "/v2/blobs",
        "/v2/blobs/{id}/transactions",
      ]) {
        const parameters = document.paths![path]!.get!.parameters;
        expect(parameters).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: "cursor" }),
            expect.objectContaining({
              name: "ps",
              schema: expect.objectContaining({ minimum: 1, maximum: 100 }),
            }),
          ])
        );
        expect(parameters).not.toEqual(
          expect.arrayContaining([expect.objectContaining({ name: "p" })])
        );
      }
    });

    it("should document the legacy page-number routes", () => {
      const document = generateOpenApiDocument(router, {
        title: "Legacy pagination test",
        version: "1.0.0",
        baseUrl,
        options: { override: openApiOverride },
      });
      for (const path of ["/blocks", "/transactions", "/blobs"]) {
        const parameters = document.paths![path]!.get!.parameters;
        expect(parameters).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: "p" }),
            expect.objectContaining({ name: "ps" }),
          ])
        );
        expect(parameters).not.toEqual(
          expect.arrayContaining([expect.objectContaining({ name: "cursor" })])
        );
      }
    });

    it.each(["blocks", "transactions", "blobs"])(
      "should keep the /%s page-number contract",
      async (resource) => {
        await aggregateMetrics(ctx.prisma);
        const request = async (query = "") => {
          const response = await fetch(`${baseUrl}/${resource}${query}`);
          expect(response.status).toBe(200);
          return response.json();
        };
        const defaults = await request();
        expect(defaults).toEqual(await request("?p=1&ps=50"));
        expect(defaults).not.toHaveProperty("pagination");
        expect(Object.keys(defaults)).toEqual([resource]);
        const all = await request("?ps=101");
        const first = await request("?p=1&ps=2");
        const second = await request("?p=2&ps=2");
        expect(first[resource]).toEqual(all[resource].slice(0, 2));
        expect(second[resource]).toEqual(all[resource].slice(2, 4));
        const countField = `total${resource[0]!.toUpperCase()}${resource.slice(
          1
        )}`;
        const counted = await request("?p=2&ps=2&count=true");
        expect(counted[resource]).toEqual(second[resource]);
        expect(counted[countField]).toBe(all[resource].length);
        const invalid = await fetch(`${baseUrl}/${resource}?p=0`);
        expect(invalid.status).toBe(400);
      }
    );

    it.each([
      "blocks",
      "transactions",
      "blobs",
      "blobs/blobHash001/transactions",
    ])(
      "should reject cursor positions above the database range for /v2/%s",
      async (resource) => {
        const response = await fetch(`${baseUrl}/v2/${resource}?ps=1`);
        expect(response.status).toBe(200);
        const first = await response.json();
        const token = JSON.parse(
          Buffer.from(first.pagination.nextCursor, "base64url").toString()
        );
        const numericPositions = token.position.flatMap(
          (value: unknown, index: number) =>
            typeof value === "number" ? [index] : []
        );
        expect(numericPositions.length).toBeGreaterThan(0);
        for (const index of numericPositions) {
          for (const [value, status] of [
            [2147483647, 200],
            [2147483648, 400],
          ] as const) {
            const position = [...token.position];
            position[index] = value;
            const cursor = Buffer.from(
              JSON.stringify({ ...token, position })
            ).toString("base64url");
            const result = await fetch(
              `${baseUrl}/v2/${resource}?ps=1&cursor=${cursor}`
            );
            expect(result.status).toBe(status);
            if (status === 400) {
              expect((await result.json()).message).toBe("Invalid cursor.");
            }
          }
        }
      }
    );

    it.each(["blocks", "transactions", "blobs"])(
      "should keep filters consistent between /%s and its /v2 route",
      async (resource) => {
        const filterCases: Record<string, string>[] = [
          { sort: "asc", startBlock: "1002", endBlock: "1007" },
          { startSlot: "102", endSlot: "107" },
          { startDate: "2023-08-31T00:00:00.000Z" },
          { from: "address1" },
          { address: "address2" },
          { rollups: "optimism" },
          { type: "reorged" },
        ];
        for (const filters of filterCases) {
          const query = new URLSearchParams({
            ps: "100",
            ...filters,
          }).toString();
          const legacy = await fetch(`${baseUrl}/${resource}?${query}`);
          const cursor = await fetch(`${baseUrl}/v2/${resource}?${query}`);
          expect(legacy.status).toBe(200);
          expect(cursor.status).toBe(200);
          expect((await legacy.json())[resource]).toEqual(
            (await cursor.json())[resource]
          );
        }
      }
    );

    it.each([
      ["blocks", "blocks"],
      ["transactions", "transactions"],
      ["blobs", "blobs"],
      ["blobs/blobHash001/transactions", "transactions"],
    ])(
      "should paginate /v2/%s and reject page numbers",
      async (resource, key) => {
        const response = await fetch(`${baseUrl}/v2/${resource}?ps=1`);
        expect(response.status).toBe(200);
        const first = await response.json();
        expect(first.pagination.previousCursor).toBeNull();
        expect(first.pagination.nextCursor).toEqual(expect.any(String));
        const next = await fetch(
          `${baseUrl}/v2/${resource}?ps=1&cursor=${first.pagination.nextCursor}`
        );
        expect(next.status).toBe(200);
        const second = await next.json();
        expect(second[key]).not.toEqual(first[key]);
        const previous = await fetch(
          `${baseUrl}/v2/${resource}?ps=1&cursor=${second.pagination.previousCursor}`
        );
        expect((await previous.json())[key]).toEqual(first[key]);
        const legacy = await fetch(`${baseUrl}/v2/${resource}?p=1`);
        expect(legacy.status).toBe(400);
        expect((await legacy.json()).message).toContain("p parameter");
      }
    );
  });
});
