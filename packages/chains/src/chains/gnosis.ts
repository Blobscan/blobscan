import { Chain } from "../Chain";
import type { BaseChainBlobParams } from "../types";

/**
 * The blob parameters of Gnosis. They are the same in all its forks: 1 gwei
 * minimum blob base fee, 1 target and 2 max blobs per block, update fraction
 * 1,112,826. They agree with the blob gas price of Gnosis receipts (block
 * 33,051,635 in Dencun and block 48,495,545 in Pectra).
 */
const gnosisBlobParams: Partial<BaseChainBlobParams> = {
  minBlobBaseFee: BigInt(1_000_000_000),
  blobBaseFeeUpdateFraction: BigInt(1_112_826),
  maxBlobsPerBlock: 2,
  targetBlobsPerBlock: 1,
};

export const gnosis = new Chain(
  100,
  "gnosis",
  { number: 32_880_709 },
  {
    dencun: {
      activationDate: new Date("2024-03-11T18:30:20Z"),
      activationSlot: 14_237_696,
    },
    pectra: {
      activationDate: new Date("2025-04-30T14:03:40Z"),
      activationSlot: 21_405_696,
    },
  },
  16,
  5,
  gnosisBlobParams
);
