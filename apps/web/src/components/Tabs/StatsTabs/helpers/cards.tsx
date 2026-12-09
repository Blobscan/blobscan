import type { ReactNode } from "react";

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
import type { MetricProgressBarType } from "~/components/Cards/MetricProgressBar";
import { MetricRangeBar } from "~/components/Cards/MetricRangeBar";
import type { MetricRangeBarMarker } from "~/components/Cards/MetricRangeBar";
import { EthFiatDisplay } from "~/components/Displays/EthFiatDisplay";
import { FiatDisplay } from "~/components/Displays/FiatDisplay";
import type { MetricsSectionCard } from "~/components/Layouts/MetricsSectionLayout";
import type {
  ChartMetric,
  TimeseriesDataset,
} from "~/components/TimeseriesCharts/helpers";
import { TooltipContent } from "~/components/Tooltip";
import { capitalize } from "~/utils";
import type { StatsSectionProps } from "../types";
import {
  formatPeriod,
  getPeriodAverage,
  getPeriodName,
  getPeriodValueExtremes,
} from "./periods";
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

/**
 * The markers of the lowest and the highest averages of one period, for a
 * bar that shows an average of the time frame. When the two averages are the
 * same, for example with only one period, there are no markers.
 */
export function getPeriodAverageMarkers(
  extremes: PeriodValueExtremes | undefined,
  {
    labels,
    renderTooltip,
  }: {
    /** The short texts of the markers, for example "Min avg". */
    labels: { min: string; max: string };
    /** The tooltip of a marker. The heading names the period length. */
    renderTooltip: (heading: string, value: PeriodValue) => ReactNode;
  }
): MetricRangeBarMarker[] | undefined {
  if (!extremes || extremes.min.value === extremes.max.value) {
    return undefined;
  }

  const periodName = getPeriodName(extremes.granularity);

  return [
    {
      label: labels.min,
      value: extremes.min.value,
      tooltip: renderTooltip(`Lowest ${periodName} average`, extremes.min),
    },
    {
      label: labels.max,
      value: extremes.max.value,
      tooltip: renderTooltip(`Highest ${periodName} average`, extremes.max),
    },
  ];
}

export type PeriodRangeBarProps = {
  /** The value of the dot: the average of the time frame. */
  average?: number | bigint | null;
  /** The periods with the lowest and the highest values. */
  extremes?: PeriodValueExtremes;
  isLoading: boolean;
  /**
   * What the value of one period is. "total": a count of the period, for
   * example its active addresses. The ends are "Lowest week" and "Highest
   * week", and the dot is "Weekly average". "average": an average of the
   * period, for example its average fee. The ends are the lowest and the
   * highest weekly averages, the dot is "Average", and the markers "Min avg"
   * and "Max avg" show the amounts of the ends above the bar.
   */
  periodValue?: "total" | "average";
  /** See MetricProgressBar. */
  type?: MetricProgressBarType;
  /** The unit of a count, for example "senders". */
  unit?: string;
  ariaLabel: string;
};

/**
 * A bar from the period with the lowest value to the period with the highest
 * value, with a dot at the average. The tooltips of the ends show their
 * periods. For the average of a period, markers show the ends, the same as
 * the markers of the price cards. The periods are those of the chart: the time frame and the
 * granularity set them. The bar loads while its data loads. It is not there
 * when a value is not known.
 */
export function PeriodRangeBar({
  average,
  extremes,
  isLoading,
  periodValue = "total",
  type,
  unit,
  ariaLabel,
}: PeriodRangeBarProps) {
  if (isLoading) {
    return <MetricProgressBarSkeleton />;
  }

  if (average === undefined || average === null || !extremes) {
    return null;
  }

  const { granularity = "day" } = extremes;
  const periodName = getPeriodName(granularity);
  const isTotal = periodValue === "total";
  const end = (name: "Lowest" | "Highest", { value, at }: PeriodValue) => ({
    label: isTotal ? `${name} ${granularity}` : `${name} ${periodName} avg`,
    value,
    detail: formatPeriod(at, granularity),
  });

  const markers = isTotal
    ? undefined
    : getPeriodAverageMarkers(extremes, {
        labels: { min: "Min avg", max: "Max avg" },
        renderTooltip: (heading, { value, at }) => (
          <TooltipContent heading={heading}>
            <span className="text-content-light dark:text-content-dark">
              {formatAmount(value, type ?? "count", "full", { unit })}
            </span>{" "}
            {formatPeriod(at, granularity)}
          </TooltipContent>
        ),
      });

  return (
    <MetricRangeBar
      value={Number(average)}
      valueLabel={isTotal ? `${capitalize(periodName)} average` : "Average"}
      range={{
        min: end("Lowest", extremes.min),
        max: end("Highest", extremes.max),
      }}
      markers={markers}
      // The markers show the amounts of the ends.
      hideScale={markers !== undefined}
      type={type}
      unit={unit}
      ariaLabel={ariaLabel}
    />
  );
}

export type PeriodAverageCardOptions = Pick<
  MetricsSectionCard,
  "name" | "description"
> & {
  /** The dataset with the periods of the chart. */
  dataset?: TimeseriesDataset;
  /** The metric with a count for each period. */
  metric: ChartMetric;
  isLoading: boolean;
  /** The unit of the count, for example "senders". */
  unit: string;
  ariaLabel: string;
};

/**
 * A card with the average of a count in the closed periods of a chart, and
 * a bar from the lowest to the highest period. The value has no decimals.
 * After the data loads, a value that is not known shows N/A.
 */
export function buildPeriodAverageCard({
  name,
  description,
  dataset,
  metric,
  isLoading,
  unit,
  ariaLabel,
}: PeriodAverageCardOptions): MetricsSectionCard {
  const average = getPeriodAverage(dataset, metric);

  return {
    name,
    description,
    metric: {
      primary: {
        value:
          average !== undefined
            ? Math.round(average)
            : isLoading
            ? undefined
            : null,
      },
    },
    footer: (
      <PeriodRangeBar
        average={average}
        extremes={getPeriodValueExtremes(dataset, metric)}
        isLoading={isLoading}
        unit={unit}
        ariaLabel={ariaLabel}
      />
    ),
    hasBar: true,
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

  const markers = getPeriodAverageMarkers(averages, {
    labels: { min: "Min avg", max: "Max avg" },
    renderTooltip: (heading, { value, at }) => (
      <TooltipContent heading={heading}>
        <span className="text-content-light dark:text-content-dark">
          {formatAmount(value, type, "full")}
        </span>{" "}
        {formatPeriod(at, averages?.granularity)}
      </TooltipContent>
    ),
  });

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
