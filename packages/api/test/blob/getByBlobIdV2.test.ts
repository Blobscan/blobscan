import { beforeAll, describe, expect, it } from "vitest";

import { createTestContext } from "../helpers";
import type { BlobCaller } from "./caller";
import { createBlobCaller } from "./caller";

describe("getByBlobIdV2", () => {
  let blobCaller: BlobCaller;

  beforeAll(async () => {
    blobCaller = createBlobCaller(await createTestContext());
  });

  describe("when the blob exists", () => {
    it("should return the blob with the first page of its transactions", async () => {
      const result = await blobCaller.getByBlobIdV2({
        id: "blobHash001",
        expand: "transaction",
      });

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
  });

  describe("when the blob has more than one page", () => {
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
  });

  describe("when the request sends count", () => {
    it("should not count the transactions, also with count", async () => {
      const result = await blobCaller.getByBlobIdV2({
        id: "blobHash001",
        count: true,
      } as Parameters<BlobCaller["getByBlobIdV2"]>[0]);

      expect(result).not.toHaveProperty("totalTransactions");
    });
  });

  describe("when the blob does not exist", () => {
    it("should fail with NOT_FOUND", async () => {
      await expect(
        blobCaller.getByBlobIdV2({ id: "nonExistingHash" })
      ).rejects.toMatchObject({ code: "NOT_FOUND" });
    });
  });
});
