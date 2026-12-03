import { z } from "@blobscan/zod";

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

const responseBlobOnTxSchema = prismaBlobOnTransactionSchema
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
 * A blob and the number of its transactions, without the transactions.
 * `GET /v2/blobs/{id}` returns this format. The size of the response does not
 * change with the number of transactions.
 */
export const responseBlobSummarySchema = baseBlobSchema.extend({
  // The number of transactions of the blob in canonical blocks.
  transactionCount: z.number().int().nonnegative(),
});

export const responseBlobSchema = responseBlobSummarySchema.extend({
  transactions: z.array(responseBlobTransactionSchema),
});

export const responseBlobOnTransactionSchema = responseBlobOnTxSchema
  .merge(baseBlobSchema)
  .extend({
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

export type ResponseBlobSummary = z.input<typeof responseBlobSummarySchema>;
export type ResponseBlob = z.input<typeof responseBlobSchema>;
export type ResponseBlobTransaction = z.input<
  typeof responseBlobTransactionSchema
>;
export type ResponseBlobOnTransaction = z.input<
  typeof responseBlobOnTransactionSchema
>;
