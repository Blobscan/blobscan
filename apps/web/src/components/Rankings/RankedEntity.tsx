import type { FC } from "react";

import { rollupIcons } from "@blobscan/rollups/icons";

import { getBrandColorStyle } from "~/components/Badges/BrandBadge";
import { RollupBadge } from "~/components/Badges/RollupBadge";
import { Icon } from "~/components/Icon";
import { Link } from "~/components/Link";
import { routes } from "~/routes";
import { capitalize, shortenHash, toChecksumAddress } from "~/utils";
import { getRollupDefinition } from "./helpers";
import type { RankingItem } from "./helpers";

export type RankedEntityProps = Pick<RankingItem, "rollup" | "address">;

/**
 * The name of a ranked entity. A rollup shows its icon and its name. A
 * sender address shows a link to its page, and the icon of its rollup when
 * it has a rollup label.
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
        <span className="min-w-0 truncate" title={checksumAddress}>
          <Link href={routes.address(address)}>
            {shortenHash(checksumAddress, 6)}
          </Link>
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

  const { id, definition } = rollupInfo;

  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span
        className="shrink-0 text-[var(--brand-color-light)] dark:text-[var(--brand-color-dark)]"
        style={getBrandColorStyle(definition.color)}
      >
        <Icon
          src={rollupIcons[id]}
          title={definition.name}
          className={definition.iconClassname}
          size="md"
        />
      </span>
      <span className="truncate text-content-light dark:text-content-dark">
        {definition.name}
      </span>
    </span>
  );
};
