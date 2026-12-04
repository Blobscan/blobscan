import { z } from "@blobscan/zod";

import { paginationResponseSchema } from "../../../pagination";
import {
  baseBlobSchema,
  baseBlockSchema,
  baseTransactionSchema,
  prismaBlobOnTransactionSchema,
} from "../../../zod-schemas";

/**
 * The maximum number of transactions that `blob.getByBlobId` returns.
 * Usually, a blob is in one transaction. But some blobs are in thousands of
 * transactions. `transactionCount` gives the total.
 * `GET /v2/blobs/{id}/transactions` lists all the transactions.
 */
export const DEFAULT_BLOB_TRANSACTIONS_LIMIT = 100;
export const MAX_BLOB_TRANSACTIONS_LIMIT = 1000;

export const blobTransactionsLimitSchema = z.object({
  transactionsLimit: z
    .number()
    .int()
    .positive()
    .max(MAX_BLOB_TRANSACTIONS_LIMIT)
    .default(DEFAULT_BLOB_TRANSACTIONS_LIMIT),
});

/**
 * The position of a blob in a transaction.
 */
export const responseBlobOnTxSchema = prismaBlobOnTransactionSchema
  .omit({ blobHash: true })
  .required({
    blockHash: true,
    blockNumber: true,
    blockTimestamp: true,
    index: true,
    txHash: true,
    txIndex: true,
  });

export const responseBlobTransactionSchema = responseBlobOnTxSchema
  .merge(
    baseTransactionSchema
      .omit({
        hash: true,
        blockNumber: true,
        blockTimestamp: true,
        blockHash: true,
      })
      .partial()
  )
  .extend({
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
    ethUsdPrice: z.number().optional(),
  });

/**
 * A blob without its transactions and without their count.
 * `GET /v2/blobs/{id}` returns this format. The size and the cost of the
 * response do not change with the number of transactions.
 * `GET /v2/blobs/{id}/transactions` lists and counts the transactions.
 */
export const responseBlobSummarySchema = baseBlobSchema;

export const responseBlobSchema = baseBlobSchema.extend({
  // The number of transactions of the blob in canonical blocks.
  transactionCount: z.number().int().nonnegative(),
  transactions: z.array(responseBlobTransactionSchema),
});

/**
 * A position of a blob in a transaction, in the format of the items of
 * `GET /v2/blobs` without the blob fields. `transaction` and `block` are there
 * only when expanded.
 */
export const responseBlobPositionSchema = responseBlobOnTxSchema.extend({
  block: baseBlockSchema
    .omit({
      hash: true,
      number: true,
      timestamp: true,
    })
    .optional(),
  transaction: baseTransactionSchema
    .omit({
      hash: true,
      blockNumber: true,
      blockTimestamp: true,
      blockHash: true,
    })
    .optional(),
});

export const responseBlobOnTransactionSchema =
  responseBlobPositionSchema.merge(baseBlobSchema);

/**
 * A page of the positions of a blob. `GET /v2/blobs/{id}` returns the first
 * page in the blob, and `GET /v2/blobs/{id}/transactions` returns each page.
 * The pages use the same rows, order and cursor, so the `nextCursor` of the
 * blob works on `GET /v2/blobs/{id}/transactions`.
 */
export const responseBlobPositionsPageSchema = z.object({
  pagination: paginationResponseSchema,
  transactions: responseBlobPositionSchema.array(),
  totalTransactions: z.number().optional(),
});

/**
 * `GET /v2/blobs/{id}`: the blob and the first page of its positions. It has
 * no total: the total depends on the list parameters (for example `type`), so
 * it is not a field of the blob. `GET /v2/blobs/{id}/transactions` gives it.
 */
export const responseBlobV2Schema = responseBlobSummarySchema.merge(
  responseBlobPositionsPageSchema.omit({ totalTransactions: true })
);

export type ResponseBlobSummary = z.input<typeof responseBlobSummarySchema>;
export type ResponseBlob = z.input<typeof responseBlobSchema>;
export type ResponseBlobTransaction = z.input<
  typeof responseBlobTransactionSchema
>;
export type ResponseBlobOnTransaction = z.input<
  typeof responseBlobOnTransactionSchema
>;
export type ResponseBlobPosition = z.input<typeof responseBlobPositionSchema>;
export type ResponseBlobPositionsPage = z.input<
  typeof responseBlobPositionsPageSchema
>;
export type ResponseBlobV2 = z.input<typeof responseBlobV2Schema>;
