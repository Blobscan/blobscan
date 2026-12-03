import type { Prisma } from "@blobscan/db";
import { z } from "@blobscan/zod";

import {
  withCursorPagination,
  withCursorPaginationSchema,
} from "../../middlewares/withCursorPagination";
import {
  createExpandsSchema,
  withExpands,
} from "../../middlewares/withExpands";
import {
  withFilters,
  withSortFilterSchema,
  withTypeFilterSchema,
} from "../../middlewares/withFilters";
import { paginate, paginationResponseSchema } from "../../pagination";
import { publicProcedure } from "../../procedures";
import { normalize } from "../../utils";
import type { CompletedPrismaBlobTransaction } from "./helpers";
import {
  BLOB_TRANSACTIONS_ORDER_FIELDS,
  createBlobIdWhere,
  createBlobNotFoundError,
  createBlobTransactionSelect,
  findTransactionsEthUsdPrices,
  responseBlobTransactionSchema,
  toResponseBlobTransaction,
} from "./helpers";

const outputSchema = z
  .object({
    pagination: paginationResponseSchema,
    transactions: responseBlobTransactionSchema.array(),
    totalTransactions: z.number().optional(),
  })
  .transform(normalize);

/**
 * Lists the transactions of a blob with cursor pagination. Usually, a blob is
 * in one transaction. But some blobs are in thousands of transactions.
 * The rows do not include the blob. `GET /v2/blobs/{id}` returns the blob.
 * With `expand=transaction`, each row has the same transaction fields and
 * ETH/USD prices as the `transactions` of `GET /blobs/{id}`.
 */
export const getTransactionsByBlobId = publicProcedure
  .meta({
    openapi: {
      method: "GET",
      path: "/v2/blobs/{id}/transactions",
      tags: ["beta"],
      summary:
        "retrieves the transactions of the blob with the given versioned hash or kzg commitment.",
    },
  })
  .input(z.object({ id: z.string() }))
  .input(withCursorPaginationSchema)
  .use(withCursorPagination)
  .input(withSortFilterSchema.merge(withTypeFilterSchema))
  .use(withFilters)
  .input(createExpandsSchema(["transaction", "block"]))
  .use(withExpands)
  .output(outputSchema)
  .query(
    async ({
      ctx: { count, expands, filters, pagination, prisma },
      input: { id },
    }) => {
      const blob = await prisma.blob.findFirst({
        select: { versionedHash: true },
        where: createBlobIdWhere(id),
      });

      if (!blob) {
        throw createBlobNotFoundError(id);
      }

      const baseWhere: Prisma.BlobsOnTransactionsWhereInput = {
        blobHash: blob.versionedHash,
        block: { transactionForks: filters.blockType },
      };

      const [{ items, pagination: pageInfo }, totalTransactions] =
        await Promise.all([
          paginate({
            sort: filters.sort,
            ...pagination,
            // The same total order as `GET /blobs/{id}` and `GET /v2/blobs`.
            fields: BLOB_TRANSACTIONS_ORDER_FIELDS,
            fetchPage: ({ where, orderBy, take }) =>
              prisma.blobsOnTransactions.findMany({
                select: createBlobTransactionSelect(expands),
                where: {
                  AND: [
                    baseWhere,
                    where as Prisma.BlobsOnTransactionsWhereInput,
                  ],
                },
                orderBy:
                  orderBy as Prisma.BlobsOnTransactionsOrderByWithRelationInput[],
                take,
              }),
          }),
          count
            ? prisma.blobsOnTransactions.count({ where: baseWhere })
            : undefined,
        ]);

      const blobTransactions =
        items as unknown as CompletedPrismaBlobTransaction[];
      const isExpandEnabled = !!expands.block || !!expands.transaction;
      const ethUsdPrices = isExpandEnabled
        ? await findTransactionsEthUsdPrices(prisma, blobTransactions)
        : [];

      return {
        pagination: pageInfo,
        transactions: blobTransactions.map((blobTransaction, i) =>
          toResponseBlobTransaction(blobTransaction, ethUsdPrices[i])
        ),
        totalTransactions,
      };
    }
  );
