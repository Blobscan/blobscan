import dayjs from "@blobscan/dayjs";

import {
  NETWORK_WIDE_DESCRIPTION,
  NetworkWideBadge,
} from "~/components/Badges/NetworkWideBadge";
import type {
  MetricCardProps,
  MetricProp,
} from "~/components/Cards/MetricCard";

/**
 * The date of a maximum or minimum value, for the text under the value of a
 * card. The date is in UTC, the same as the address cards.
 */
export function formatExtremeDate(date?: Date | null): string | undefined {
  return date ? dayjs.utc(date).format("[on] MMM D, YYYY") : undefined;
}

/** Gives `a - b`, or undefined when a value is not known. */
export function difference<T extends bigint | number>(a?: T, b?: T) {
  return a !== undefined && b !== undefined ? ((a - b) as T) : undefined;
}

/**
 * The value of a fee card: in USD when the network has an ETH price, else in
 * ether. The value loads while `hasEthPrice` is not known.
 */
export function buildFeeMetric(
  hasEthPrice: boolean | undefined,
  { usd, eth }: { usd?: number; eth?: bigint }
): MetricProp["primary"] {
  return hasEthPrice === true
    ? { value: usd, type: "fiat" }
    : { value: hasEthPrice === false ? eth : undefined, type: "ethereum" };
}

/**
 * Marks a card as network-wide when a filter is set: the filters do not
 * change its value.
 */
export function markNetworkWide(
  card: MetricCardProps,
  isFiltered: boolean
): MetricCardProps {
  if (!isFiltered) {
    return card;
  }

  return {
    ...card,
    description: card.description ? (
      <>
        {card.description} {NETWORK_WIDE_DESCRIPTION}
      </>
    ) : (
      NETWORK_WIDE_DESCRIPTION
    ),
    badge: <NetworkWideBadge />,
  };
}
