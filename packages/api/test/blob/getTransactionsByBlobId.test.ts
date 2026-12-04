import { beforeAll, describe, expect, it } from "vitest";

import type { TRPCContext } from "../../src/context";
import { createTestContext } from "../helpers";
import type { BlobCaller } from "./caller";
import { createBlobCaller } from "./caller";

const position = ({
  txHash,
  index,
}: {
  txHash: string;
  index?: number | null;
}) => `${txHash}:${index}`;

describe("getTransactionsByBlobId", () => {
  let ctx: TRPCContext;
  let blobCaller: BlobCaller;

  beforeAll(async () => {
    ctx = await createTestContext();
    blobCaller = createBlobCaller(ctx);
  });

  it("should return the transactions of the blob without repeating the blob", async () => {
    const { transactions } = await blobCaller.getTransactionsByBlobId({
      id: "blobHash001",
      ps: 100,
    });

    expect(transactions.length).toBeGreaterThan(1);

    for (const transaction of transactions) {
      expect(transaction).not.toHaveProperty("versionedHash");
      expect(transaction).not.toHaveProperty("commitment");
      expect(transaction).not.toHaveProperty("dataStorageReferences");
    }
  });

  it("should page through every transaction once and count them", async () => {
    const { transactions: all, totalTransactions } =
      await blobCaller.getTransactionsByBlobId({
        id: "blobHash001",
        ps: 100,
        count: true,
      });
    const paged: string[] = [];
    let cursor: string | undefined;

    do {
      const page = await blobCaller.getTransactionsByBlobId({
        id: "blobHash001",
        ps: 5,
        cursor,
      });

      paged.push(...page.transactions.map(position));
      cursor = page.pagination.nextCursor ?? undefined;
    } while (cursor);

    expect(totalTransactions).toBe(all.length);
    expect(paged).toEqual(all.map(position));
  });

  it("should return the same transactions by KZG commitment", async () => {
    await expect(
      blobCaller.getTransactionsByBlobId({ id: "commitment001", ps: 100 })
    ).resolves.toEqual(
      await blobCaller.getTransactionsByBlobId({ id: "blobHash001", ps: 100 })
    );
  });

  it("should return the positions of getByBlobId, in the same order", async () => {
    const { transactions } = await blobCaller.getTransactionsByBlobId({
      id: "blobHash001",
      ps: 100,
    });
    const legacy = await blobCaller.getByBlobId({ id: "blobHash001" });

    expect(transactions.map(position)).toEqual(
      legacy.transactions.map(position)
    );
  });

  describe("when expanding the transaction", () => {
    it("should return the rows of GET /v2/blobs without the blob fields", async () => {
      const { transactions } = await blobCaller.getTransactionsByBlobId({
        id: "blobHash004",
        ps: 100,
        expand: "transaction,block",
      });
      const { blobs } = await blobCaller.getAllByCursor({
        ps: 100,
        expand: "transaction,block",
      });

      expect(transactions.length).toBeGreaterThan(0);

      for (const row of transactions) {
        const blobRow = blobs.find(
          ({ txHash, index }) => txHash === row.txHash && index === row.index
        );
        const {
          versionedHash: _,
          commitment: _commitment,
          proof: _proof,
          size: _size,
          usageSize: _usageSize,
          dataStorageReferences: _dataStorageReferences,
          ...blobRowWithoutBlob
        } = blobRow ?? ({} as NonNullable<typeof blobRow>);

        expect(row).toEqual(blobRowWithoutBlob);
      }
    });

    it("should give the category and the rollup in the transaction", async () => {
      const {
        transactions: [row],
      } = await blobCaller.getTransactionsByBlobId({
        id: "blobHash004",
        expand: "transaction",
      });

      expect(row?.transaction).toMatchObject({
        category: expect.any(String),
      });
      expect(row?.transaction).toHaveProperty("rollup");
    });

    it("should not put the transaction fields on the row", async () => {
      const {
        transactions: [row],
      } = await blobCaller.getTransactionsByBlobId({
        id: "blobHash004",
        expand: "transaction",
      });

      expect(row).not.toHaveProperty("blobGasUsed");
      expect(row).not.toHaveProperty("from");
    });
  });

  describe("when expanding the transaction and the block", () => {
    it("should keep the values of the transaction and of the block apart", async () => {
      const {
        transactions: [row],
      } = await blobCaller.getTransactionsByBlobId({
        id: "blobHash004",
        expand: "transaction,block",
      });
      const block = await ctx.prisma.block.findUniqueOrThrow({
        where: { hash: row?.blockHash },
      });

      expect(row?.block?.blobGasUsed?.toString()).toBe(
        block.blobGasUsed.toString()
      );
      expect(row?.transaction?.blobGasUsed).not.toEqual(
        row?.block?.blobGasUsed
      );
      expect(row?.block).toMatchObject({ slot: block.slot });
    });
  });

  describe("when the blob is only in a reorged block", () => {
    const REORGED_BLOB =
      "0x01d5cc28986f58db309e0fae63b60ade81a01667721e190ec142051240b5d436";

    it("should list only canonical transactions by default", async () => {
      const { transactions, totalTransactions } =
        await blobCaller.getTransactionsByBlobId({
          id: REORGED_BLOB,
          count: true,
        });

      expect(transactions).toHaveLength(0);
      expect(totalTransactions).toBe(0);
    });

    it("should list the reorged transaction when the type is reorged", async () => {
      const { transactions } = await blobCaller.getTransactionsByBlobId({
        id: REORGED_BLOB,
        type: "reorged",
      });

      expect(transactions).toHaveLength(1);
    });

    it("should count only canonical transactions in getByBlobId", async () => {
      const legacy = await blobCaller.getByBlobId({ id: REORGED_BLOB });

      expect(legacy.transactionCount).toBe(0);
    });

    it("should not list the reorged transaction in getByBlobId", async () => {
      const { transactions } = await blobCaller.getByBlobId({
        id: REORGED_BLOB,
        expand: "transaction",
      });

      expect(transactions).toEqual([]);
    });
  });

  it("should fail when the blob does not exist", async () => {
    await expect(
      blobCaller.getTransactionsByBlobId({ id: "nonExistingHash" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
