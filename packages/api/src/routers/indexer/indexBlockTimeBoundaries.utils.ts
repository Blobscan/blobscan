import type { Chain } from "@blobscan/chains";

import type { RawBlockTimeBoundary } from "./indexBlockTimeBoundaries";

const SECONDS_PER_HOUR = 3600;

/**
 * Returns the problem of a boundary, or undefined when it is valid. The
 * boundary time must be a full UTC hour or a fork activation time of the
 * chain. The block must be before the boundary time.
 */
export function getBoundaryError(
  boundary: RawBlockTimeBoundary,
  chain: Chain
): string | undefined {
  const { boundaryTime, blockTimestamp } = boundary;
  const isFullHour = boundaryTime % SECONDS_PER_HOUR === 0;
  const isForkActivation = chain.forks.some(
    ({ activationDate }) => activationDate.getTime() === boundaryTime * 1000
  );

  if (!isFullHour && !isForkActivation) {
    return `Boundary time ${boundaryTime} is not a full hour or a fork activation time`;
  }

  if (blockTimestamp >= boundaryTime) {
    return `Block ${boundary.blockHash} is not before boundary time ${boundaryTime}`;
  }
}
