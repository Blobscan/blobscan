import type { BaseChainBlobParams } from "../types";

/**
 * Blob parameters of Gnosis and its Chiado testnet, the same in Dencun and
 * Pectra: 1 gwei minimum blob
 * base fee, 1 target and 2 max blobs per block, update fraction 1,112,826.
 * Checked against the blob gas price of Gnosis receipts (block 33,051,635 and
 * block 48,495,545).
 */
export const gnosisBlobParams: Partial<BaseChainBlobParams> = {
  minBlobBaseFee: BigInt(1_000_000_000),
  blobBaseFeeUpdateFraction: BigInt(1_112_826),
  maxBlobsPerBlock: 2,
  targetBlobsPerBlock: 1,
};
