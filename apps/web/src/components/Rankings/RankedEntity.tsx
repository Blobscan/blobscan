import type { FC } from "react";

import { RollupBadge } from "~/components/Badges/RollupBadge";
import { Copyable } from "~/components/Copyable";
import { Link } from "~/components/Link";
import { routes } from "~/routes";
import { capitalize, shortenHash, toChecksumAddress } from "~/utils";
import { getRollupDefinition } from "./helpers";
import type { RankingItem } from "./helpers";

export type RankedEntityProps = Pick<RankingItem, "rollup" | "address">;

/**
 * The name of a ranked entity. A rollup shows the rollup badge of the app. A
 * sender address shows a link to its page with a copy button, as in the
 * tables, and the compact badge of its rollup when it has a rollup label.
 */
export const RankedEntity: FC<RankedEntityProps> = function ({
  rollup,
  address,
}) {
  const rollupInfo = rollup ? getRollupDefinition(rollup) : undefined;

  if (address) {
    const checksumAddress = toChecksumAddress(address);

    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0">
          <Copyable value={checksumAddress} tooltipText="Copy the address">
            <Link href={routes.address(address)}>
              {shortenHash(checksumAddress, 6)}
            </Link>
          </Copyable>
        </span>
        {rollupInfo && <RollupBadge rollup={rollupInfo.id} compact />}
      </span>
    );
  }

  if (!rollup) {
    return null;
  }

  // An unknown rollup shows its identifier.
  if (!rollupInfo) {
    return <span className="truncate">{capitalize(rollup)}</span>;
  }

  // On a narrow screen, the full badge does not fit next to a long value.
  // There, the compact badge shows with a name that can be cut.
  return (
    <>
      <span className="hidden sm:block">
        <RollupBadge rollup={rollupInfo.id} />
      </span>
      <span className="flex min-w-0 items-center gap-1.5 sm:hidden">
        <RollupBadge rollup={rollupInfo.id} compact />
        <span className="truncate">{rollupInfo.definition.name}</span>
      </span>
    </>
  );
};
