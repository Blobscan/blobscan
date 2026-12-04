import type { EthUsdPrice, Prisma } from "@blobscan/db";
import { z } from "@blobscan/zod";

import { withBlobSignedUrls } from "../../middlewares/withBlobSignedUrls";
import {
  withCursorPagination,
  withCursorPaginationSchema,
} from "../../middlewares/withCursorPagination";
import type { ExpandedBlock } from "../../middlewares/withExpands";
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
import { betaOpenApiMeta, normalize } from "../../utils";
import { baseBlockSchema } from "../../zod-schemas";
import type { CompletedPrismaTransaction } from "../tx/helpers";
import {
  createTransactionSelect,
  responseTransactionSchema,
  toResponseTransaction,
} from "../tx/helpers";
import {
  baseBlobOnTransactionSelect,
  BLOB_TRANSACTIONS_ORDER_FIELDS,
  createBlobIdWhere,
  createBlobNotFoundError,
  findTransactionsEthUsdPrices,
  responseBlobOnTxSchema,
} from "./helpers";

/**
 * A position of the blob in a transaction. With `expand=transaction`,
 * `transaction` has the same format as the items of `GET /v2/transactions`.
 * With `expand=block`, `block` has the block of the transaction.
 */
const responseBlobPositionSchema = responseBlobOnTxSchema.extend({
  transaction: responseTransactionSchema.optional(),
  block: baseBlockSchema
    .omit({
      hash: true,
      number: true,
      timestamp: true,
    })
    .partial({
      blobGasBaseUsdFee: true,
      blobGasUsdPrice: true,
    })
    .optional(),
});

type ResponseBlobPosition = z.input<typeof responseBlobPositionSchema>;

type PrismaBlobPosition = Prisma.BlobsOnTransactionsGetPayload<{
  select: typeof baseBlobOnTransactionSelect;
}> & { block?: ExpandedBlock };

const outputSchema = z
  .object({
    pagination: paginationResponseSchema,
    transactions: responseBlobPositionSchema.array(),
    totalTransactions: z.number().optional(),
  })
  .transform(normalize);

function toResponseBlobPosition(
  { blobHash: _, block, ...position }: PrismaBlobPosition,
  transaction: CompletedPrismaTransaction | undefined,
  ethUsdPrice: EthUsdPrice["price"] | undefined
): ResponseBlobPosition {
  const responsePosition: ResponseBlobPosition = { ...position };

  if (transaction) {
    responsePosition.transaction = toResponseTransaction(
      transaction,
      ethUsdPrice
    );
  }

  if (block) {
    const { computeUsdFields, ...restBlock } = block;

    responsePosition.block = {
      ...restBlock,
      ...(ethUsdPrice ? computeUsdFields(ethUsdPrice) : {}),
    };
  }

  return responsePosition;
}

/**
 * Lists the positions of a blob in transactions, with cursor pagination.
 * Usually, a blob is in one transaction. But some blobs are in thousands of
 * transactions, and a transaction can contain the same blob more than one
 * time. The rows do not include the blob: `GET /v2/blobs/{id}` returns it.
 *
 * The procedure reads the page from the positions of the blob. Then, for
 * `expand=transaction`, it reads the transactions of the page by hash. Thus,
 * the cost of a page does not change with the number of transactions in the
 * database.
 */
export const getTransactionsByBlobId = publicProcedure
  .meta(
    betaOpenApiMeta(
      "/blobs/{id}/transactions",
      "retrieves the transactions of the blob with the given versioned hash or kzg commitment."
    )
  )
  .input(z.object({ id: z.string() }))
  .input(withCursorPaginationSchema)
  .use(withCursorPagination)
  .input(withSortFilterSchema.merge(withTypeFilterSchema))
  .use(withFilters)
  .input(createExpandsSchema(["transaction", "block"]))
  .use(withExpands)
  .output(outputSchema)
  .use(withBlobSignedUrls)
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
                select: {
                  ...baseBlobOnTransactionSelect,
                  ...(expands.block ? { block: expands.block } : {}),
                },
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

      const positions = items as unknown as PrismaBlobPosition[];
      const txHashes = [...new Set(positions.map(({ txHash }) => txHash))];
      const isExpandEnabled = !!expands.block || !!expands.transaction;

      const [transactions, ethUsdPrices] = await Promise.all([
        expands.transaction && txHashes.length
          ? (prisma.transaction.findMany({
              // The same fields as the items of `GET /v2/transactions`.
              select: createTransactionSelect({}),
              where: { hash: { in: txHashes } },
            }) as unknown as Promise<CompletedPrismaTransaction[]>)
          : [],
        isExpandEnabled ? findTransactionsEthUsdPrices(prisma, positions) : [],
      ]);
      const transactionByHash = new Map(
        transactions.map((transaction) => [transaction.hash, transaction])
      );

      return {
        pagination: pageInfo,
        transactions: positions.map((position, i) =>
          toResponseBlobPosition(
            position,
            transactionByHash.get(position.txHash),
            ethUsdPrices[i]
          )
        ),
        totalTransactions,
      };
    }
  );
