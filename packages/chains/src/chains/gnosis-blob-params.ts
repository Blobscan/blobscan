import type { BaseChainBlobParams } from "../types";

/**
 * The blob parameters of Gnosis and of its testnet, Chiado. They are the same
 * in all their forks: 1 gwei minimum blob base fee, 1 target and 2 max blobs
 * per block, update fraction 1,112,826. They agree with the blob gas price of
 * Gnosis receipts (block 33,051,635 in Dencun and block 48,495,545 in Pectra)
 * and of Chiado receipts (blocks 8,021,406 and 8,021,407 in Dencun), and with
 * the blob schedule of Chiado's current fork (Fusaka) in its eth_config.
 */
export const gnosisBlobParams: Partial<BaseChainBlobParams> = {
  minBlobBaseFee: BigInt(1_000_000_000),
  blobBaseFeeUpdateFraction: BigInt(1_112_826),
  maxBlobsPerBlock: 2,
  targetBlobsPerBlock: 1,
};
