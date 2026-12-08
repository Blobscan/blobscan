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

type ExpandedPrismaTransaction = NonNullable<
  CompletedPrismaBlobTransaction["transaction"]
>;
type ExpandedPrismaBlock = NonNullable<CompletedPrismaBlobTransaction["block"]>;

function toResponseExpandedTransaction(
  {
    block: txBlock,
    decodedFields,
    from,
    fromId,
    toId,
    computeBlobGasBaseFee,
    computeUsdFields,
    ...restTx
  }: ExpandedPrismaTransaction,
  ethUsdPrice: EthUsdPrice["price"] | undefined
) {
  return {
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

function toResponseExpandedBlock(
  { computeUsdFields, ...restBlock }: ExpandedPrismaBlock,
  ethUsdPrice: EthUsdPrice["price"] | undefined
) {
  return {
    ...restBlock,
    ...(ethUsdPrice ? computeUsdFields(ethUsdPrice) : {}),
  };
}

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
  const responseBlobTx: ResponseBlobTransaction = {
    // `transaction` and `block` are there only when expanded. The flat format
    // has no `blobGasPrice`, and its `index` is the position of the blob, not
    // the index of the transaction.
    ...(transaction
      ? (({ index: _, blobGasPrice: _blobGasPrice, ...txFields }) => txFields)(
          toResponseExpandedTransaction(transaction, ethUsdPrice)
        )
      : {}),
    ...position,
    ethUsdPrice: ethUsdPrice?.toNumber(),
  };

  if (block) {
    responseBlobTx.block = toResponseExpandedBlock(block, ethUsdPrice);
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
  return {
    ...position,
    ...(transaction
      ? { transaction: toResponseExpandedTransaction(transaction, ethUsdPrice) }
      : {}),
    ...(block ? { block: toResponseExpandedBlock(block, ethUsdPrice) } : {}),
  };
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
