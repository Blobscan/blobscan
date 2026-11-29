import { beforeAll, describe, expect, it } from "vitest";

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
  let blobCaller: BlobCaller;

  beforeAll(async () => {
    blobCaller = createBlobCaller(await createTestContext());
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

  it("should return the transactions of getByBlobId, in the same order", async () => {
    const { transactions } = await blobCaller.getTransactionsByBlobId({
      id: "blobHash004",
      ps: 100,
      expand: "transaction",
    });
    const legacy = await blobCaller.getByBlobId({
      id: "blobHash004",
      expand: "transaction",
    });

    expect(transactions).toEqual(legacy.transactions);
  });

  describe("when the blob is only in a reorged block", () => {
    const REORGED_BLOB =
      "0x01d5cc28986f58db309e0fae63b60ade81a01667721e190ec142051240b5d436";

    it("should list the reorged transaction by default", async () => {
      const { transactions, totalTransactions } =
        await blobCaller.getTransactionsByBlobId({
          id: REORGED_BLOB,
          count: true,
        });

      expect(transactions).toHaveLength(1);
      expect(totalTransactions).toBe(1);
    });

    it("should filter the transactions by block type", async () => {
      const canonical = await blobCaller.getTransactionsByBlobId({
        id: REORGED_BLOB,
        type: "canonical",
      });
      const reorged = await blobCaller.getTransactionsByBlobId({
        id: REORGED_BLOB,
        type: "reorged",
      });

      expect(canonical.transactions).toHaveLength(0);
      expect(reorged.transactions).toHaveLength(1);
    });

    it("should count the transaction in getByBlobIdV2 and getByBlobId", async () => {
      const v2 = await blobCaller.getByBlobIdV2({ id: REORGED_BLOB });
      const legacy = await blobCaller.getByBlobId({ id: REORGED_BLOB });

      expect(v2.transactionCount).toBe(1);
      expect(legacy.transactionCount).toBe(1);
    });
  });

  it("should fail when the blob does not exist", async () => {
    await expect(
      blobCaller.getTransactionsByBlobId({ id: "nonExistingHash" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
