import type * as forks from "./forks";

export type ForkName = keyof typeof forks;

export interface BaseChainBlobParams {
  blobBaseFeeUpdateFraction: bigint;
  bytesPerFieldElement: number;
  fieldElementsPerBlob: number;
  gasPerBlob: bigint;
  maxBlobsPerBlock: number;
  minBlobBaseFee: bigint;
  targetBlobsPerBlock: number;
}

export interface DerivedChainBlobParams {
  blobGasLimit: bigint;
  targetBlobGasPerBlock: bigint;
}
export type ChainBlobParams = BaseChainBlobParams & DerivedChainBlobParams;

export type ForkActivationParams = {
  activationSlot: number;
  activationDate: Date;
  /**
   * Blob parameters of this chain that differ from the fork's defaults in
   * `forks.ts` (which are Ethereum mainnet's). Gnosis, for example, has a 1 gwei
   * minimum blob base fee and 2 blobs per block.
   */
  blobParamOverrides?: Partial<BaseChainBlobParams>;
};

export type Fork = {
  forkName: ForkName;
  blobParams: ChainBlobParams;
  activationSlot: number;
  activationDate: Date;
};
