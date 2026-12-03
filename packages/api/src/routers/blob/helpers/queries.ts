import { TRPCError } from "@trpc/server";

import type { BlobscanPrismaClient, EthUsdPrice } from "@blobscan/db";

import type { Expands } from "../../../middlewares/withExpands";
import { normalizePrismaBlobDataStorageReferencesFields } from "../../../utils";
import { toResponseBlob } from "./mappers";
import type { ResponseBlob, ResponseBlobSummary } from "./schemas";
import { DEFAULT_BLOB_TRANSACTIONS_LIMIT } from "./schemas";
import type {
  CompletedPrismaBlob,
  ExtendedBlobDataStorageReference,
} from "./selects";
import {
  baseBlobSelect,
  CANONICAL_BLOB_TRANSACTIONS_COUNT,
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
