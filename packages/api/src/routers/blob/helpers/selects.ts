import type {
  BlobscanPrismaClient,
  ExtendedBlobDataStorageReferenceSelect,
  Prisma,
} from "@blobscan/db";

import type {
  ExpandedBlob,
  ExpandedBlock,
  ExpandedTransaction,
  Expands,
} from "../../../middlewares/withExpands";
import type { Filters } from "../../../middlewares/withFilters";
import type { Prettify } from "../../../types";
import { DEFAULT_BLOB_TRANSACTIONS_LIMIT } from "./schemas";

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

export type CompletedPrismaBlobTransaction =
  CompletedPrismaBlob["transactions"][number];

/**
 * Selects a transaction of a blob without the blob. The row has the position
 * of the blob, and the block and the transaction when they are expanded.
 * `getByBlobId`, `getByBlobIdV2` and `getTransactionsByBlobId` use this
 * select.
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
 * `GET /v2/blobs/{id}/transactions` lists and counts them by default.
 */
export const canonicalBlobTransactionsWhere = {
  block: { transactionForks: { none: {} } },
} satisfies Prisma.BlobsOnTransactionsWhereInput;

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
    // No `_count` here: Prisma computes a filtered relation count with a
    // subquery that groups the whole `blobs_on_transactions` table before it
    // joins the blob, which takes minutes on mainnet. `findResponseBlob`
    // counts the blob's transactions in a separate query instead.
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
