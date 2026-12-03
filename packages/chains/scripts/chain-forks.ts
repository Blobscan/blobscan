import path from "path";

import * as chains from "../src/chains";

/**
 * The path of the chain forks file that Dagster reads. The Dagster image is
 * built from apps/dagster only, so it cannot read this package. This file
 * gives it the same data.
 */
export const CHAIN_FORKS_PATH = path.resolve(
  __dirname,
  "../../../apps/dagster/src/analytics/defs/chain_forks.json"
);

/**
 * Returns the content of the chain forks file: for each chain, the slot
 * length and the activation and the blob limits of each fork.
 */
export function buildChainForksJson(): string {
  const chainForks = Object.fromEntries(
    Object.values(chains)
      .sort((a, b) => a.id - b.id)
      .map((chain) => [
        chain.id,
        {
          name: chain.name,
          secondsPerSlot: chain.secondsPerSlot,
          forks: chain.forks.map((fork) => ({
            fork: fork.forkName,
            activationSlot: fork.activationSlot,
            activationDate: fork.activationDate
              .toISOString()
              .replace(".000Z", "Z"),
            maxBlobsPerBlock: fork.blobParams.maxBlobsPerBlock,
            targetBlobsPerBlock: fork.blobParams.targetBlobsPerBlock,
          })),
        },
      ])
  );

  return `${JSON.stringify(chainForks, null, 2)}\n`;
}
