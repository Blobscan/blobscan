import { Chain } from "../Chain";
import type { BaseChainBlobParams } from "../types";

/**
 * Gnosis blob parameters, the same in Dencun and Pectra: 1 gwei minimum blob
 * base fee, 1 target and 2 max blobs per block, update fraction 1,112,826.
 * Checked against the blob gas price of Gnosis receipts (block 33,051,635 and
 * block 48,495,545).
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
      blobParamOverrides: gnosisBlobParams,
    },
    pectra: {
      activationDate: new Date("2025-04-30T14:03:40Z"),
      activationSlot: 21_405_696,
      blobParamOverrides: gnosisBlobParams,
    },
  },
  16,
  5
);
