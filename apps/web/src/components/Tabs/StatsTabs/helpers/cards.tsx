import dayjs from "@blobscan/dayjs";

import {
  NETWORK_WIDE_DESCRIPTION,
  NetworkWideBadge,
} from "~/components/Badges/NetworkWideBadge";
import type {
  MetricCardProps,
  MetricProp,
} from "~/components/Cards/MetricCard";
import { MetricProgressBarSkeleton } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";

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

type Price = number | bigint | null | undefined;

export type PriceRangeBarProps = {
  isLoading: boolean;
  min: Price;
  minAt?: Date | null;
  max: Price;
  maxAt?: Date | null;
  avg: Price;
  type: "ethereum" | "fiat";
  ariaLabel: string;
};

/**
 * A bar from the lowest to the highest price, with a dot at the average
 * price. The tooltips of the ends show the full prices and their dates. The
 * bar loads while the stats load. It is not there when a price is not known.
 */
export function PriceRangeBar({
  isLoading,
  min,
  minAt,
  max,
  maxAt,
  avg,
  type,
  ariaLabel,
}: PriceRangeBarProps) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (min == null || max == null || avg == null) {
    return null;
  }

  return (
    <MetricRangeBar
      value={Number(avg)}
      valueLabel="Average"
      range={{
        min: {
          label: "Min",
          value: Number(min),
          detail: formatExtremeDate(minAt),
        },
        max: {
          label: "Max",
          value: Number(max),
          detail: formatExtremeDate(maxAt),
        },
      }}
      type={type}
      ariaLabel={ariaLabel}
    />
  );
}
