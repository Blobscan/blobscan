import { useEffect, useRef, useState } from "react";
import type { FC } from "react";

import { RollupBadge } from "~/components/Badges/RollupBadge";
import { Copyable } from "~/components/Copyable";
import { Link } from "~/components/Link";
import { routes } from "~/routes";
import type { Rollup } from "~/types";
import { capitalize, shortenHash, toChecksumAddress } from "~/utils";
import { getRollupDefinition } from "./helpers";
import type { RankingItem } from "./helpers";

// The minimum number of characters on each side of the ellipsis.
const MIN_ADDRESS_SIDE_LENGTH = 4;
// With this number of characters on each side, the address is complete.
const FULL_ADDRESS_SIDE_LENGTH = 20;
// The width of the copy button with its gap.
const COPY_BUTTON_WIDTH = 24;

function formatAddress(address: string, sideLength: number) {
  return sideLength >= FULL_ADDRESS_SIDE_LENGTH
    ? address
    : shortenHash(address, sideLength);
}

/**
 * Returns the largest number of characters on each side of the ellipsis
 * that fits in the given width, and tells if the copy button also fits.
 */
function fitAddress(
  address: string,
  width: number,
  measure: (text: string) => number
) {
  const minWidth = measure(formatAddress(address, MIN_ADDRESS_SIDE_LENGTH));
  // On a very narrow screen, the address is more important than the button.
  const hasCopyButton = width >= minWidth + COPY_BUTTON_WIDTH;
  const textWidth = hasCopyButton ? width - COPY_BUTTON_WIDTH : width;
  let sideLength = MIN_ADDRESS_SIDE_LENGTH;

  while (
    sideLength < FULL_ADDRESS_SIDE_LENGTH &&
    measure(formatAddress(address, sideLength + 1)) <= textWidth
  ) {
    sideLength++;
  }

  return { sideLength, hasCopyButton };
}

/**
 * A sender address with a link to its page and a copy button. The address
 * shows as many characters as its column permits, with a minimum of 4
 * characters on each side of the ellipsis.
 */
const RankedAddress: FC<{ address: string }> = function ({ address }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState({
    sideLength: MIN_ADDRESS_SIDE_LENGTH,
    hasCopyButton: true,
  });
  const checksumAddress = toChecksumAddress(address);

  useEffect(() => {
    const container = containerRef.current;
    const context = document.createElement("canvas").getContext("2d");

    if (!container || !context || typeof ResizeObserver === "undefined") {
      return;
    }

    const update = () => {
      context.font = getComputedStyle(container).font;

      const next = fitAddress(
        checksumAddress,
        container.clientWidth,
        // One more pixel prevents a cut that comes from a rounded width.
        (text) => Math.ceil(context.measureText(text).width) + 1
      );

      setFit((current) =>
        current.sideLength === next.sideLength &&
        current.hasCopyButton === next.hasCopyButton
          ? current
          : next
      );
    };
    const observer = new ResizeObserver(update);

    observer.observe(container);
    update();

    return () => observer.disconnect();
  }, [checksumAddress]);

  const link = (
    <Link href={routes.address(address)}>
      {formatAddress(checksumAddress, fit.sideLength)}
    </Link>
  );

  return (
    <span ref={containerRef} className="block min-w-0 flex-1">
      {fit.hasCopyButton ? (
        <Copyable value={checksumAddress} tooltipText="Copy the address">
          {link}
        </Copyable>
      ) : (
        <span title={checksumAddress}>{link}</span>
      )}
    </span>
  );
};

/**
 * A rollup with the rollup badge of the app. The full badge shows when the
 * column has space for it. If not, the compact badge shows with a name that
 * can be cut.
 */
const RankedRollup: FC<{ rollup: Rollup; name: string }> = function ({
  rollup,
  name,
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const fullBadgeRef = useRef<HTMLSpanElement>(null);
  // The width of the full badge, from the last time that it showed.
  const fullBadgeWidthRef = useRef<number>();
  const [isFull, setIsFull] = useState(true);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || typeof ResizeObserver === "undefined") {
      return;
    }

    const update = () => {
      if (fullBadgeRef.current) {
        fullBadgeWidthRef.current = fullBadgeRef.current.offsetWidth;
      }

      const fullBadgeWidth = fullBadgeWidthRef.current;

      setIsFull(
        fullBadgeWidth === undefined || fullBadgeWidth <= container.clientWidth
      );
    };
    const observer = new ResizeObserver(update);

    observer.observe(container);
    update();

    return () => observer.disconnect();
  }, [rollup]);

  return (
    <span
      ref={containerRef}
      className="flex w-full min-w-0 items-center gap-1.5"
    >
      {isFull ? (
        <span ref={fullBadgeRef} className="shrink-0">
          <RollupBadge rollup={rollup} />
        </span>
      ) : (
        <>
          <RollupBadge rollup={rollup} compact />
          <span className="truncate">{name}</span>
        </>
      )}
    </span>
  );
};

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
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        <RankedAddress address={address} />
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

  return (
    <RankedRollup rollup={rollupInfo.id} name={rollupInfo.definition.name} />
  );
};
