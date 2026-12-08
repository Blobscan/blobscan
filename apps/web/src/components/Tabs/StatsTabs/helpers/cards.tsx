import dayjs from "@blobscan/dayjs";

import {
  NETWORK_WIDE_DESCRIPTION,
  NetworkWideBadge,
} from "~/components/Badges/NetworkWideBadge";
import type { MetricCardProps } from "~/components/Cards/MetricCard";
import {
  formatAmount,
  MetricProgressBarSkeleton,
} from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import { EthFiatDisplay } from "~/components/Displays/EthFiatDisplay";
import { FiatDisplay } from "~/components/Displays/FiatDisplay";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import { TooltipContent } from "~/components/Tooltip";
import type { StatsSectionProps } from "../types";
import { formatPeriod, getPeriodName } from "./periods";
import type { PeriodValue, PeriodValueExtremes } from "./periods";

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
 * The values of a fee card: the amount in ether, and the amount in USD under
 * it when the network has an ETH price, as on the address page. The USD
 * amount loads while the stats load, or while `hasEthPrice` is not known.
 * Null shows that a value is not known, for example the execution fees of a
 * period with no execution fee data. A small amount, for example the price
 * of a unit of gas, shows the significant digits of a part of a cent.
 */
export function buildFeeValues(
  hasEthPrice: boolean | undefined,
  { usd, eth }: { usd?: number | null; eth?: bigint | number | null },
  isLoading: boolean,
  { isSmallAmount = false }: { isSmallAmount?: boolean } = {}
): Pick<
  MetricCardProps,
  "metric" | "secondaryValue" | "isSecondaryValueLoading"
> {
  return {
    metric: { primary: { value: eth, type: "ethereum" } },
    secondaryValue:
      hasEthPrice && usd !== undefined && usd !== null ? (
        isSmallAmount ? (
          <EthFiatDisplay amount={usd} />
        ) : (
          <FiatDisplay amount={usd} />
        )
      ) : undefined,
    isSecondaryValueLoading:
      // A value that is not known has no USD value.
      eth !== null &&
      (hasEthPrice === undefined || (hasEthPrice === true && isLoading)),
  };
}

/**
 * Shows N/A on the cards that have no value after the stats load. A card
 * with no value while the stats load shows a placeholder.
 */
export function markUnavailable<T extends MetricCardProps>(
  cards: T[],
  isLoading: boolean
): T[] {
  if (isLoading) {
    return cards;
  }

  return cards.map((card) =>
    card.metric && card.metric.primary.value === undefined
      ? {
          ...card,
          metric: {
            ...card.metric,
            primary: { ...card.metric.primary, value: null },
          },
          // A value that is not known has no second value.
          isSecondaryValueLoading: false,
        }
      : card
  );
}

/**
 * Marks a card as network-wide when a filter is set: the filters do not
 * change its value.
 */
export function markNetworkWide<T extends MetricCardProps>(
  card: T,
  isFiltered: boolean
): T {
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

/** The average, the lowest and the highest prices, and their dates. */
export type PriceStats = {
  avg: Price;
  min: Price;
  minAt?: Date | null;
  max: Price;
  maxAt?: Date | null;
};

export type PriceRangeBarProps = {
  isLoading: boolean;
  prices: PriceStats;
  /**
   * The lowest and the highest averages of one period, for example of one
   * day. Markers show them on the bar.
   */
  averages?: PeriodValueExtremes;
  type: "ethereum" | "fiat";
  ariaLabel: string;
};

/**
 * A bar from the lowest to the highest price, with a dot at the average
 * price. The tooltips of the ends show the full prices and their dates. On a
 * detail page, markers show the lowest and the highest averages of one
 * period. The bar loads while the stats load. It is not there when a price is
 * not known.
 */
export function PriceRangeBar({
  isLoading,
  prices: { min, minAt, max, maxAt, avg },
  averages,
  type,
  ariaLabel,
}: PriceRangeBarProps) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (min == null || max == null || avg == null) {
    return null;
  }

  const periodName = getPeriodName(averages?.granularity);
  const averageMarker = (
    label: string,
    heading: string,
    { value, at }: PeriodValue
  ) => ({
    label,
    value,
    tooltip: (
      <TooltipContent heading={heading}>
        <span className="text-content-light dark:text-content-dark">
          {formatAmount(value, type, "full")}
        </span>{" "}
        {formatPeriod(at, averages?.granularity)}
      </TooltipContent>
    ),
  });
  // When the two averages are the same, for example with only one period,
  // the markers are not shown.
  const markers =
    averages && averages.min.value !== averages.max.value
      ? [
          averageMarker(
            "Min avg",
            `Lowest ${periodName} average`,
            averages.min
          ),
          averageMarker(
            "Max avg",
            `Highest ${periodName} average`,
            averages.max
          ),
        ]
      : undefined;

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
      markers={markers}
      type={type}
      ariaLabel={ariaLabel}
    />
  );
}

export type AvgPriceCardOptions = {
  /** The section that shows the card. */
  section: Pick<StatsSectionProps, "variant" | "metrics" | "global">;
  name: string;
  /** What the price is of, for the description. For example "ETH price in USD". */
  subject: string;
  prices: PriceStats;
  /** The lowest and the highest averages of one period, on a detail page. */
  averages?: PeriodValueExtremes;
  type: "ethereum" | "fiat";
  numberFormatOpts?: Intl.NumberFormatOptions;
  ariaLabel: string;
};

/**
 * A card with an average price and a range bar from the lowest to the
 * highest price. On a detail page, the values are of the time frame and the
 * bar has markers for the lowest and the highest averages of one period.
 */
export function buildAvgPriceCard({
  section,
  name,
  subject,
  prices,
  averages,
  type,
  numberFormatOpts,
  ariaLabel,
}: AvgPriceCardOptions): MetricsSectionCard {
  const { variant, metrics, global } = section;
  const range =
    "The bar shows the lowest and the highest prices, and their dates.";

  return {
    name,
    description:
      variant === "detail"
        ? `The average ${subject} in the time frame. ${range} The markers show the lowest and the highest averages of one period of the time frame.`
        : `The average ${subject} for all time. ${range}`,
    metric: { primary: { value: prices.avg, type, numberFormatOpts } },
    footer: (
      <PriceRangeBar
        // On a detail page, the markers come from the periods of the chart.
        isLoading={!metrics || (variant === "detail" && global.isLoading)}
        prices={prices}
        averages={averages}
        type={type}
        ariaLabel={ariaLabel}
      />
    ),
  };
}
