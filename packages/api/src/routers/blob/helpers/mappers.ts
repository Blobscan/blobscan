import type { EthUsdPrice } from "@blobscan/db";

import {
  isFullyDefined,
  normalizePrismaBlobDataStorageReferencesFields,
  normalizePrismaTransactionFields,
} from "../../../utils";
import type {
  ResponseBlob,
  ResponseBlobOnTransaction,
  ResponseBlobTransaction,
} from "./schemas";
import type {
  CompletedPrismaBlob,
  CompletedPrismaBlobOnTransaction,
  CompletedPrismaBlobTransaction,
} from "./selects";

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
