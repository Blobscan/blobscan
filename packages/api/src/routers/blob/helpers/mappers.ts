import type { EthUsdPrice } from "@blobscan/db";

import {
  normalizePrismaBlobDataStorageReferencesFields,
  normalizePrismaTransactionFields,
} from "../../../utils";
import type {
  ResponseBlob,
  ResponseBlobOnTransaction,
  ResponseBlobPosition,
  ResponseBlobTransaction,
} from "./schemas";
import type {
  CompletedPrismaBlob,
  CompletedPrismaBlobOnTransaction,
  CompletedPrismaBlobTransaction,
} from "./selects";

/**
 * Maps a transaction of a blob to the flat format of the `transactions` of
 * `GET /blobs/{id}`: the position of the blob, then the transaction fields on
 * the same object, and the block in `block`.
 *
 * The block is in its own object because the block and the transaction have
 * fields with the same names (for example `blobGasUsed`). If the block fields
 * were on the same object, the block values would replace the transaction
 * values.
 *
 * @param ethUsdPrice The ETH/USD price at the minute of the transaction's block,
 * if there is one.
 */
export function toResponseBlobTransaction(
  { block, transaction, ...position }: CompletedPrismaBlobTransaction,
  ethUsdPrice: EthUsdPrice["price"] | undefined
): ResponseBlobTransaction {
  let responseBlobTx: ResponseBlobTransaction = {
    ...position,
    ethUsdPrice: ethUsdPrice?.toNumber(),
  };

  // `transaction` and `block` are there only when expanded.
  if (transaction) {
    const {
      block: txBlock,
      decodedFields,
      from,
      fromId,
      toId,
      computeBlobGasBaseFee,
      computeUsdFields,
      index: _,
      ...restPrismaTx
    } = transaction;

    responseBlobTx = {
      ...restPrismaTx,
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
      // The position fields win, for example `index` (the position of the
      // blob in the transaction).
      ...responseBlobTx,
    };
  }

  if (block) {
    const { computeUsdFields, ...restBlock } = block;

    responseBlobTx.block = {
      ...restBlock,
      ...(ethUsdPrice ? computeUsdFields(ethUsdPrice) : {}),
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

/**
 * Maps a position of a blob to the format of the items of `GET /v2/blobs`
 * without the blob fields.
 */
export function toResponseBlobPosition(
  {
    blobHash: _,
    block,
    transaction,
    ...position
  }: CompletedPrismaBlobTransaction,
  ethUsdPrice?: EthUsdPrice["price"]
): ResponseBlobPosition {
  const responsePosition: ResponseBlobPosition = { ...position };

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

    responsePosition.transaction = {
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

    responsePosition.block = {
      ...restBlock,
      ...(ethUsdPrice ? computeUsdFields(ethUsdPrice) : {}),
    };
  }

  return responsePosition;
}

export function toResponseBlobOnTransaction(
  {
    blob: { dataStorageReferences, ...blob },
    ...position
  }: CompletedPrismaBlobOnTransaction,
  ethUsdPrice?: EthUsdPrice["price"]
): ResponseBlobOnTransaction {
  return {
    ...blob,
    versionedHash: position.blobHash,
    dataStorageReferences: normalizePrismaBlobDataStorageReferencesFields(
      dataStorageReferences
    ),
    ...toResponseBlobPosition(position, ethUsdPrice),
  };
}
