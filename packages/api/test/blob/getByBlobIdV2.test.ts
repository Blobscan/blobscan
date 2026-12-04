import { beforeAll, describe, expect, it } from "vitest";

import { createTestContext } from "../helpers";
import type { BlobCaller } from "./caller";
import { createBlobCaller } from "./caller";

describe("getByBlobIdV2", () => {
  let blobCaller: BlobCaller;

  beforeAll(async () => {
    blobCaller = createBlobCaller(await createTestContext());
  });

  it("should return the blob with the first page of its transactions", async () => {
    const result = await blobCaller.getByBlobIdV2({
      id: "blobHash001",
      expand: "transaction",
    });

    expect(result).not.toHaveProperty("totalTransactions");
    expect(result).toMatchSnapshot();
  });

  it("should return the first page of getTransactionsByBlobId", async () => {
    const { transactions, pagination } = await blobCaller.getByBlobIdV2({
      id: "blobHash001",
      ps: 5,
      expand: "transaction",
    });
    const firstPage = await blobCaller.getTransactionsByBlobId({
      id: "blobHash001",
      ps: 5,
      expand: "transaction",
    });

    expect(transactions).toEqual(firstPage.transactions);
    expect(pagination).toEqual(firstPage.pagination);
  });

  it("should give a next cursor that continues on getTransactionsByBlobId", async () => {
    const position = ({ txHash, index }: { txHash: string; index: number }) =>
      `${txHash}:${index}`;
    const blob = await blobCaller.getByBlobIdV2({ id: "blobHash001", ps: 5 });
    const paged = blob.transactions.map(position);
    let cursor = blob.pagination.nextCursor ?? undefined;

    expect(cursor).toBeDefined();

    while (cursor) {
      const page = await blobCaller.getTransactionsByBlobId({
        id: "blobHash001",
        ps: 5,
        cursor,
      });

      paged.push(...page.transactions.map(position));
      cursor = page.pagination.nextCursor ?? undefined;
    }

    const { transactions: all } = await blobCaller.getTransactionsByBlobId({
      id: "blobHash001",
      ps: 100,
    });

    expect(paged).toEqual(all.map(position));
  });

  describe("when the count is requested", () => {
    it("should count all the transactions, not only the first page", async () => {
      const { transactions, totalTransactions } =
        await blobCaller.getByBlobIdV2({
          id: "blobHash001",
          ps: 5,
          count: true,
        });
      const legacy = await blobCaller.getByBlobId({ id: "blobHash001" });

      expect(transactions).toHaveLength(5);
      expect(totalTransactions).toBe(legacy.transactionCount);
    });
  });

  it("should return the same blob by KZG commitment", async () => {
    await expect(
      blobCaller.getByBlobIdV2({ id: "commitment001" })
    ).resolves.toEqual(await blobCaller.getByBlobIdV2({ id: "blobHash001" }));
  });

  it("should fail when the blob does not exist", async () => {
    await expect(
      blobCaller.getByBlobIdV2({ id: "nonExistingHash" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
