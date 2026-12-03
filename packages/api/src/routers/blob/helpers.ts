import { TRPCError } from "@trpc/server";

import type {
  BlobscanPrismaClient,
  EthUsdPrice,
  ExtendedBlobDataStorageReferenceSelect,
  Prisma,
} from "@blobscan/db";
import { z } from "@blobscan/zod";

import type {
  ExpandedBlob,
  ExpandedBlock,
  ExpandedTransaction,
  Expands,
} from "../../middlewares/withExpands";
import type { Filters } from "../../middlewares/withFilters";
import type { Prettify } from "../../types";
import { isFullyDefined } from "../../utils";
import {
  normalizePrismaBlobDataStorageReferencesFields,
  normalizePrismaTransactionFields,
} from "../../utils";
import {
  baseBlobSchema,
  baseBlockSchema,
  baseTransactionSchema,
  prismaBlobOnTransactionSchema,
} from "../../zod-schemas";

const blobDataStorageReferenceSelect = {
  blobStorage: true,
  dataReference: true,
  url: true,
} satisfies ExtendedBlobDataStorageReferenceSelect;

export const extendedBlobDataStorageReferenceArgs: Prisma.Args<
  BlobscanPrismaClient["blobDataStorageReference"],
  "findFirstOrThrow"
> = {
  select: blobDataStorageReferenceSelect,
  orderBy: {
    blobStorage: "asc",
  },
};

export const baseBlobSelect = {
  commitment: true,
  proof: true,
  size: true,
  usageSize: true,
  versionedHash: true,
} satisfies Prisma.BlobSelect;

export const baseBlobOnTransactionSelect = {
  blobHash: true,
  blockHash: true,
  blockNumber: true,
  blockTimestamp: true,
  index: true,
  txHash: true,
  txIndex: true,
} satisfies Prisma.BlobsOnTransactionsSelect;

export type ExtendedBlobDataStorageReference = NonNullable<
  Prisma.Result<
    BlobscanPrismaClient["blobDataStorageReference"],
    { select: typeof blobDataStorageReferenceSelect },
    "findFirst"
  >
>;
type PrismaBlob = Prisma.BlobGetPayload<{
  select: typeof baseBlobSelect;
}> & {
  dataStorageReferences: ExtendedBlobDataStorageReference[];
};

type PrismaBlobOnTransaction = Prisma.BlobsOnTransactionsGetPayload<{
  select: typeof baseBlobOnTransactionSelect;
}>;

export type CompletedPrismaBlob = Prettify<
  PrismaBlob & {
    _count: { transactions: number };
    transactions: Prettify<
      PrismaBlobOnTransaction & {
        block?: ExpandedBlock;
        transaction?: ExpandedTransaction & {
          block: { blobGasPrice: ExpandedBlock["blobGasPrice"] };
        };
      }
    >[];
  }
>;

export type CompletedPrismaBlobOnTransaction = Prettify<
  PrismaBlobOnTransaction & {
    blob: {
      dataStorageReferences: ExtendedBlobDataStorageReference[];
    } & ExpandedBlob;
    block?: ExpandedBlock;
    transaction?: ExpandedTransaction & {
      block: { blobGasPrice: ExpandedBlock["blobGasPrice"] };
    };
  }
>;

export function createBlobListWhere({
  blockFilters = {},
  blockType,
  transactionFilters,
}: Filters): Prisma.BlobsOnTransactionsWhereInput {
  return {
    blockNumber: blockFilters.number,
    blockTimestamp: blockFilters.timestamp,
    block: {
      slot: blockFilters.slot,
      transactionForks: blockType,
    },
    transaction: transactionFilters,
  };
}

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
 * Selects a transaction of a blob without the blob. The row has the position
 * of the blob, and the block and the transaction when they are expanded.
 * `getByBlobId` and `getTransactionsByBlobId` use this select.
 */
export function createBlobTransactionSelect(expands: Expands) {
  const blockExpand = expands.block ? { block: expands.block } : {};
  const txExpand = expands.transaction
    ? {
        transaction: {
          select: {
            ...expands.transaction.select,
            block: {
              select: {
                blobGasPrice: true,
              },
            },
          },
        },
      }
    : {};

  return {
    ...baseBlobOnTransactionSelect,
    ...blockExpand,
    ...txExpand,
  } satisfies Prisma.BlobsOnTransactionsSelect;
}

/**
 * Selects the transactions of a blob that are in canonical blocks.
 * `GET /blobs/{id}` lists and counts only these transactions.
 * `GET /v2/blobs/{id}` counts them. `GET /v2/blobs/{id}/transactions` lists
 * them by default.
 */
const canonicalBlobTransactionsWhere = {
  block: { transactionForks: { none: {} } },
} satisfies Prisma.BlobsOnTransactionsWhereInput;

const CANONICAL_BLOB_TRANSACTIONS_COUNT = {
  where: canonicalBlobTransactionsWhere,
} satisfies Prisma.BlobCountOutputTypeCountTransactionsArgs;

/**
 * The fields that sort the transactions of a blob. `getByBlobId` and
 * `getTransactionsByBlobId` sort by these fields, and `GET /v2/blobs` does
 * too. All the fields use the same direction. Together, they give a total
 * order. Thus, each request returns the transactions in the same order.
 */
export const BLOB_TRANSACTIONS_ORDER_FIELDS = [
  { name: "blockTimestamp", type: "date" },
  { name: "txIndex", type: "number" },
  { name: "index", type: "number" },
  { name: "txHash", type: "string" },
] as const;

export function createBlobSelect(
  expands: Expands,
  transactionsLimit: number = DEFAULT_BLOB_TRANSACTIONS_LIMIT
) {
  return {
    ...baseBlobSelect,
    dataStorageReferences: extendedBlobDataStorageReferenceArgs,
    transactions: {
      select: createBlobTransactionSelect(expands),
      where: canonicalBlobTransactionsWhere,
      orderBy: BLOB_TRANSACTIONS_ORDER_FIELDS.map(({ name }) => ({
        [name]: "desc" as const,
      })),
      take: transactionsLimit,
    },
    _count: {
      select: { transactions: CANONICAL_BLOB_TRANSACTIONS_COUNT },
    },
  } satisfies Prisma.BlobSelect;
}

export function createBlobsOnTransactionsSelect(expands: Expands) {
  return {
    ...createBlobTransactionSelect(expands),
    blob: {
      select: {
        ...baseBlobSelect,
        dataStorageReferences: extendedBlobDataStorageReferenceArgs,
      },
    },
  } satisfies Prisma.BlobsOnTransactionsSelect;
}

/**
 * Finds a blob by its versioned hash or by its KZG commitment.
 */
export function createBlobIdWhere(id: string) {
  return {
    OR: [{ versionedHash: id }, { commitment: id }],
  } satisfies Prisma.BlobWhereInput;
}

export function createBlobNotFoundError(id: string) {
  return new TRPCError({
    code: "NOT_FOUND",
    message: `No blob with versioned hash or kzg commitment '${id}'.`,
  });
}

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
export type CompletedPrismaBlobTransaction =
  CompletedPrismaBlob["transactions"][number];
export type ResponseBlobOnTransaction = z.input<
  typeof responseBlobOnTransactionSchema
>;

/**
 * @param ethUsdPrice The ETH/USD price at the minute of the transaction's block,
 * if there is one.
 */
export function toResponseBlobTransaction(
  { block, transaction, ...restBlobOnTx }: CompletedPrismaBlobTransaction,
  ethUsdPrice: EthUsdPrice["price"] | undefined
): ResponseBlobTransaction {
  // `block` and `transaction` are there only when expanded.
  const { computeUsdFields, ...restBlock }: Partial<NonNullable<typeof block>> =
    block ?? {};
  const prismaTx: Partial<NonNullable<typeof transaction>> = transaction ?? {};
  const blockUsdFields =
    ethUsdPrice && computeUsdFields ? computeUsdFields(ethUsdPrice) : undefined;
  const txBlock = {
    ...restBlock,
    ...(blockUsdFields ?? {}),
  };

  let responseBlobTx: ResponseBlobTransaction = {
    ...restBlobOnTx,
    ...txBlock,
    ethUsdPrice: ethUsdPrice?.toNumber(),
  };

  if (isFullyDefined(prismaTx)) {
    const {
      block,
      decodedFields,
      from,
      fromId,
      toId,
      computeBlobGasBaseFee,
      computeUsdFields,
      index: _,
      ...restPrismaTx
    } = prismaTx;

    responseBlobTx = {
      ...restPrismaTx,
      ...responseBlobTx,
      ...normalizePrismaTransactionFields({
        decodedFields,
        from,
        fromId,
        toId,
      }),
      blobGasBaseFee: computeBlobGasBaseFee(block.blobGasPrice),
      ...(ethUsdPrice
        ? computeUsdFields({
            blobGasPrice: block.blobGasPrice,
            ethUsdPrice,
          })
        : {}),
    };
  }

  return responseBlobTx;
}

/**
 * @param ethUsdPrices The ETH/USD price of each transaction, in the order of
 * `transactions`; `undefined` where there is no price.
 */
export function toResponseBlob(
  {
    _count,
    dataStorageReferences,
    transactions: blobOnTxs,
    ...prismaBlob
  }: CompletedPrismaBlob,
  ethUsdPrices: (EthUsdPrice["price"] | undefined)[]
): ResponseBlob {
  return {
    ...prismaBlob,
    transactionCount: _count.transactions,
    dataStorageReferences: normalizePrismaBlobDataStorageReferencesFields(
      dataStorageReferences
    ),
    transactions: blobOnTxs.map((blobOnTx, i) =>
      toResponseBlobTransaction(blobOnTx, ethUsdPrices[i])
    ),
  };
}

export function toResponseBlobOnTransaction(
  prismaBlobOnTransaction: CompletedPrismaBlobOnTransaction,
  ethUsdPrice?: EthUsdPrice["price"]
): ResponseBlobOnTransaction {
  const {
    blobHash,
    blob: { dataStorageReferences, ...blob },
    transaction,
    block,
    ...restBlobOnTransaction
  } = prismaBlobOnTransaction;

  const responseBlobOnTx: ResponseBlobOnTransaction = {
    ...blob,
    versionedHash: blobHash,
    dataStorageReferences: normalizePrismaBlobDataStorageReferencesFields(
      dataStorageReferences
    ),
    ...restBlobOnTransaction,
  };

  if (transaction) {
    const {
      block: txBlock,
      decodedFields,
      from,
      fromId,
      toId,
      computeBlobGasBaseFee,
      computeUsdFields,
      ...restTx
    } = transaction;

    responseBlobOnTx.transaction = {
      ...restTx,
      blobGasPrice: txBlock.blobGasPrice,
      ...normalizePrismaTransactionFields({
        decodedFields,
        from,
        fromId,
        toId,
      }),
      blobGasBaseFee: computeBlobGasBaseFee(txBlock.blobGasPrice),
      ...(ethUsdPrice
        ? computeUsdFields({
            blobGasPrice: txBlock.blobGasPrice,
            ethUsdPrice,
          })
        : {}),
    };
  }

  if (block) {
    const { computeUsdFields, ...restBlock } = block;
    responseBlobOnTx.block = {
      ...restBlock,
      ...(ethUsdPrice ? computeUsdFields(ethUsdPrice) : {}),
    };
  }

  return responseBlobOnTx;
}

/**
 * Gets a blob by its versioned hash or KZG commitment, in the response format
 * of `blob.getByBlobId`. Returns `null` if the blob does not exist.
 *
 * All the procedures that return a blob for the `getByBlobId` cache must use
 * this function, so that the cached data has the same format.
 */
export async function findResponseBlob(
  prisma: BlobscanPrismaClient,
  expands: Expands,
  id: string,
  transactionsLimit: number = DEFAULT_BLOB_TRANSACTIONS_LIMIT
): Promise<ResponseBlob | null> {
  const isExpandEnabled = !!expands.block || !!expands.transaction;

  const prismaBlob = (await prisma.blob.findFirst({
    select: createBlobSelect(expands, transactionsLimit),
    where: createBlobIdWhere(id),
  })) as unknown as CompletedPrismaBlob | null;

  if (!prismaBlob) {
    return null;
  }

  const ethUsdPrices = isExpandEnabled
    ? await findTransactionsEthUsdPrices(prisma, prismaBlob.transactions)
    : [];

  return toResponseBlob(prismaBlob, ethUsdPrices);
}

/**
 * Gets a blob by its versioned hash or KZG commitment, in the format of
 * `responseBlobSummarySchema`. Returns `null` if the blob does not exist.
 */
export async function findBlobSummary(
  prisma: BlobscanPrismaClient,
  id: string
): Promise<ResponseBlobSummary | null> {
  const prismaBlob = await prisma.blob.findFirst({
    select: {
      ...baseBlobSelect,
      dataStorageReferences: extendedBlobDataStorageReferenceArgs,
      _count: {
        select: { transactions: CANONICAL_BLOB_TRANSACTIONS_COUNT },
      },
    },
    where: createBlobIdWhere(id),
  });

  if (!prismaBlob) {
    return null;
  }

  const { _count, dataStorageReferences, ...blob } = prismaBlob;

  return {
    ...blob,
    dataStorageReferences: normalizePrismaBlobDataStorageReferencesFields(
      dataStorageReferences as ExtendedBlobDataStorageReference[]
    ),
    transactionCount: _count.transactions,
  };
}

/**
 * Gets the ETH/USD price of each transaction at the minute of its block.
 * The prices have the same order as `transactions`. If a minute has no price,
 * the item is `undefined`.
 *
 * The function reads only the prices of the given transactions. It matches
 * each price to its transaction by the minute, not by the position.
 */
export async function findTransactionsEthUsdPrices(
  prisma: BlobscanPrismaClient,
  transactions: { blockTimestamp: Date }[]
): Promise<(EthUsdPrice["price"] | undefined)[]> {
  const toMinute = (timestamp: Date) =>
    Math.floor(timestamp.getTime() / 60_000) * 60_000;
  const minutes = [
    ...new Set(
      transactions.map(({ blockTimestamp }) => toMinute(blockTimestamp))
    ),
  ];

  if (!minutes.length) {
    return [];
  }

  const prices = await prisma.ethUsdPrice.findMany({
    select: { price: true, timestamp: true },
    where: { timestamp: { in: minutes.map((minute) => new Date(minute)) } },
  });
  const priceByMinute = new Map(
    prices.map(({ price, timestamp }) => [timestamp.getTime(), price])
  );

  return transactions.map(({ blockTimestamp }) =>
    priceByMinute.get(toMinute(blockTimestamp))
  );
}
