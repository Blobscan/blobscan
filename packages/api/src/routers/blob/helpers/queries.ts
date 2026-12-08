import { TRPCError } from "@trpc/server";

import type { BlobscanPrismaClient, EthUsdPrice, Prisma } from "@blobscan/db";

import type { Expands } from "../../../middlewares/withExpands";
import type { Filters } from "../../../middlewares/withFilters";
import { paginate } from "../../../pagination";
import { normalizePrismaBlobDataStorageReferencesFields } from "../../../utils";
import { toResponseBlob, toResponseBlobPosition } from "./mappers";
import type {
  ResponseBlob,
  ResponseBlobPositionsPage,
  ResponseBlobV2,
} from "./schemas";
import { DEFAULT_BLOB_TRANSACTIONS_LIMIT } from "./schemas";
import type {
  CompletedPrismaBlob,
  CompletedPrismaBlobTransaction,
  ExtendedBlobDataStorageReference,
} from "./selects";
import {
  baseBlobSelect,
  BLOB_TRANSACTIONS_ORDER_FIELDS,
  canonicalBlobTransactionsWhere,
  createBlobTransactionSelect,
  createBlobIdWhere,
  createBlobSelect,
  extendedBlobDataStorageReferenceArgs,
} from "./selects";

export function createBlobNotFoundError(id: string) {
  return new TRPCError({
    code: "NOT_FOUND",
    message: `No blob with versioned hash or kzg commitment '${id}'.`,
  });
}

/**
 * Gets a blob by its versioned hash or KZG commitment, in the response format
 * of `blob.getByBlobId`. Returns `null` if the blob does not exist.
 *
 * `blob.getByBlobId` uses this function. The `/v2` procedures use
 * `findResponseBlobV2`.
 */
export async function findResponseBlob(
  prisma: BlobscanPrismaClient,
  expands: Expands,
  id: string,
  transactionsLimit: number = DEFAULT_BLOB_TRANSACTIONS_LIMIT
): Promise<ResponseBlob | null> {
  const isExpandEnabled = !!expands.block || !!expands.transaction;

  const blob = await prisma.blob.findFirst({
    select: createBlobSelect(expands, transactionsLimit),
    where: createBlobIdWhere(id),
  });

  if (!blob) {
    return null;
  }

  // Counted on its own, filtered by the blob's hash, so that the query reads
  // only this blob's rows (see `createBlobSelect`).
  const transactionCount = await prisma.blobsOnTransactions.count({
    where: {
      blobHash: blob.versionedHash,
      ...canonicalBlobTransactionsWhere,
    },
  });
  const prismaBlob = {
    ...blob,
    _count: { transactions: transactionCount },
  } as unknown as CompletedPrismaBlob;

  const ethUsdPrices = isExpandEnabled
    ? await findTransactionsEthUsdPrices(prisma, prismaBlob.transactions)
    : [];

  return toResponseBlob(prismaBlob, ethUsdPrices);
}

/**
 * Gets a blob by its versioned hash or KZG commitment, without its positions.
 * Returns `null` if the blob does not exist.
 */
async function findBlobFields(
  prisma: BlobscanPrismaClient,
  id: string
): Promise<Omit<ResponseBlobV2, "transactions" | "pagination"> | null> {
  const prismaBlob = await prisma.blob.findFirst({
    select: {
      ...baseBlobSelect,
      dataStorageReferences: extendedBlobDataStorageReferenceArgs,
    },
    where: createBlobIdWhere(id),
  });

  if (!prismaBlob) {
    return null;
  }

  const { dataStorageReferences, ...blob } = prismaBlob;

  return {
    ...blob,
    dataStorageReferences: normalizePrismaBlobDataStorageReferencesFields(
      dataStorageReferences as ExtendedBlobDataStorageReference[]
    ),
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

type BlobPositionsPageOptions = {
  expands: Expands;
  blockType: Filters["blockType"];
  sort: Filters["sort"];
  cursor?: string;
  limit: number;
  count: boolean;
};

/**
 * Gets a page of the positions of a blob in transactions, with cursor
 * pagination. `GET /v2/blobs/{id}` (the first page) and
 * `GET /v2/blobs/{id}/transactions` (each page) use this function, so that
 * their rows, order and cursors are the same.
 *
 * The query starts from the positions of the blob
 * (`blobs_on_transactions_blob_order_idx`), so the cost of a page depends on
 * the page size, not on the number of transactions of the blob.
 */
export async function findBlobPositionsPage(
  prisma: BlobscanPrismaClient,
  {
    versionedHash,
    expands,
    blockType,
    sort,
    cursor,
    limit,
    count,
  }: BlobPositionsPageOptions & { versionedHash: string }
): Promise<ResponseBlobPositionsPage> {
  const baseWhere: Prisma.BlobsOnTransactionsWhereInput = {
    blobHash: versionedHash,
    block: { transactionForks: blockType },
  };

  const [{ items, pagination }, totalTransactions] = await Promise.all([
    paginate({
      sort,
      cursor,
      limit,
      // The same total order as `GET /blobs/{id}` and `GET /v2/blobs`.
      fields: BLOB_TRANSACTIONS_ORDER_FIELDS,
      fetchPage: ({ where, orderBy, take }) =>
        prisma.blobsOnTransactions.findMany({
          select: createBlobTransactionSelect(expands),
          where: {
            AND: [baseWhere, where as Prisma.BlobsOnTransactionsWhereInput],
          },
          orderBy:
            orderBy as Prisma.BlobsOnTransactionsOrderByWithRelationInput[],
          take,
        }),
    }),
    count ? prisma.blobsOnTransactions.count({ where: baseWhere }) : undefined,
  ]);

  return {
    pagination,
    transactions: (items as unknown as CompletedPrismaBlobTransaction[]).map(
      (position) => toResponseBlobPosition(position)
    ),
    ...(count ? { totalTransactions } : {}),
  };
}

/**
 * Gets a blob by its versioned hash or KZG commitment, with the first page of
 * its positions, in the format of `GET /v2/blobs/{id}`. Returns `null` if the
 * blob does not exist.
 *
 * `blob.getAdjacentBlob` uses this function too, so that the client can put
 * its result in the cache of `blob.getByBlobIdV2`.
 */
export async function findResponseBlobV2(
  prisma: BlobscanPrismaClient,
  id: string,
  options: Omit<BlobPositionsPageOptions, "cursor" | "count">
): Promise<ResponseBlobV2 | null> {
  const blob = await findBlobFields(prisma, id);

  if (!blob) {
    return null;
  }

  const { pagination, transactions } = await findBlobPositionsPage(prisma, {
    ...options,
    versionedHash: blob.versionedHash,
    count: false,
  });

  return { ...blob, transactions, pagination };
}
