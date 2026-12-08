import type { FC, ReactNode } from "react";
import { animated, useSpring } from "@react-spring/web";
import cn from "classnames";

import "react-loading-skeleton/dist/skeleton.css";
import Skeleton from "react-loading-skeleton";

import { findBestUnit, formatWei, prettyFormatWei } from "@blobscan/eth-format";

import { ContentReveal } from "~/components/ContentReveal";
import { HelpIcon } from "~/components/HelpIcon";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import {
  findDisplayEthUnit,
  formatBytes,
  formatDayCount,
  formatNumber,
  parseDecimalNumber,
  parseSuffixedNumber,
} from "~/utils";
import type { ByteUnit } from "~/utils";
import { Card } from "./Card";
import { MetricBreakdown, MetricBreakdownSkeleton } from "./MetricBreakdown";
import type { MetricBreakdownProps } from "./MetricBreakdown";

export type MetricType =
  | "standard"
  | "bytes"
  | "ethereum"
  | "fiat"
  | "percentage"
  | "days";

type Metric = {
  /** Undefined loads the value. Null shows that the value is unavailable. */
  value?: bigint | number | null;
  numberFormatOpts?: Intl.NumberFormatOptions;
  type?: MetricType;
  /**
   * The unit after a value that has no unit of its type, for example
   * "blobs" after a count.
   */
  unit?: string;
  /**
   * The byte unit of a "bytes" value. Give it to use the unit of a bar under
   * the value. The best unit for the value is used if not given.
   */
  byteUnit?: ByteUnit;
  /** A text after the value, for example "of target". */
  label?: string;
};

export type MetricProp = {
  primary: Metric;
  secondary?: Metric;
};
/**
 * The text of the second value. A percentage has at most two decimals, the
 * same as the first value, so a caller can give a value that is not rounded.
 */
export function formatSecondaryValue({
  value,
  type,
  numberFormatOpts,
}: Metric): string {
  if (value === undefined || value === null) {
    return "";
  }

  if (type === "percentage") {
    return `${formatNumber(value, "standard", {
      maximumFractionDigits: 2,
      ...numberFormatOpts,
    })}%`;
  }

  return String(value);
}

export type MetricCardProps = Partial<{
  name: string;
  compact: boolean;
  metric: MetricProp;
  /**
   * A second form of the value, on a line under it. For example, the USD
   * value of an amount in ether.
   */
  secondaryValue: ReactNode;
  /** True while the second value loads. */
  isSecondaryValueLoading: boolean;
  /** Widths of the value placeholders, in pixels or CSS units. */
  skeletonOpts: {
    primaryWidth?: number | string;
    secondaryWidth?: number | string;
  };
  /** A text that tells what the metric is. An icon after the name shows it. */
  description: ReactNode;
  /**
   * A bar under the value that divides a total into parts, for example the
   * used and the unused space.
   */
  breakdown: MetricBreakdownProps;
  /**
   * Any content under the value, for example a bar. The card shows it also
   * when it has no value.
   */
  footer: ReactNode;
  /** Classes of the card, for example its place in a grid. */
  className: string;
  /** A small mark after the name, for example the scope of the value. */
  badge: ReactNode;
}>;

/**
 *  Creates a placeholder string that takes up the maximum amount of space the input could take with
 *  that amount of characters
 */
function createPlaceholder(input: string): string {
  /**
   * We replace all numeric characters with '8' because it takes up the most pixels compared to
   * other numbers
   */
  const replacedString = input.replace(/[0-9]/g, "8");
  return replacedString;
}

const SMALL_AMOUNT_SIGNIFICANT_DIGITS = 3;

/** The full text of a number, with no compact notation. */
function formatFullNumber(
  value: number | bigint,
  opts?: Intl.NumberFormatOptions
) {
  return Intl.NumberFormat("en-US", {
    notation: "standard",
    maximumFractionDigits: 3,
    ...opts,
  }).format(value);
}

function parseMetricValue(
  value: number | bigint,
  {
    type,
    compact,
    numberFormatOpts,
    unit: defaultUnit,
    byteUnit,
  }: {
    type: MetricType;
    compact?: boolean;
    numberFormatOpts?: Intl.NumberFormatOptions;
    unit?: string;
    byteUnit?: ByteUnit;
  } = {
    type: "standard",
    compact: false,
  }
) {
  // A large number has a compact notation, for example "3.04B". The card
  // shows the full value in a tooltip.
  const isHugeNumber = value > 1e9;
  const inputMode = compact ? "compact" : "standard";
  const mode = isHugeNumber ? "compact" : inputMode;
  let formattedValue: string;
  // The full value, when the card shows a shorter form of it.
  let fullValue: string | undefined;
  let isSmallAmount = false;

  switch (type) {
    case "bytes":
      formattedValue = formatBytes(value, { unit: byteUnit });
      break;
    case "ethereum": {
      const toUnit = findDisplayEthUnit(value);
      // The amount is less than 0.1 of its unit: it shows its first
      // significant digits, for example "0.0897 Gwei".
      isSmallAmount = toUnit !== findBestUnit(value);

      formattedValue = prettyFormatWei(value, {
        toUnit,
        numberFormatOpts: isSmallAmount
          ? {
              notation: "standard",
              maximumSignificantDigits: SMALL_AMOUNT_SIGNIFICANT_DIGITS,
            }
          : { notation: "standard", ...numberFormatOpts },
      });
      fullValue = isSmallAmount ? formatWei(value) : undefined;
      break;
    }
    case "fiat":
      formattedValue = `${formatNumber(value, mode, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        ...numberFormatOpts,
      })} USD`;
      fullValue = isHugeNumber
        ? `${formatFullNumber(value, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
            ...numberFormatOpts,
          })} USD`
        : undefined;
      break;
    case "percentage":
      formattedValue = `${formatNumber(value, mode, {
        maximumFractionDigits: 2,
        ...numberFormatOpts,
      })} %`;
      break;
    case "days":
      // The total number of days animates. The displayed text, for example
      // "1 year, 35 days", comes from that number on each frame.
      formattedValue = Number(value).toString();
      break;
    default:
      formattedValue = formatNumber(value, mode, {
        maximumSignificantDigits: compact ? 2 : undefined,
        ...numberFormatOpts,
      });
      fullValue = isHugeNumber
        ? [formatFullNumber(value, numberFormatOpts), defaultUnit]
            .filter(Boolean)
            .join(" ")
        : undefined;
      break;
  }

  const [value_ = "0", unit = defaultUnit ?? ""] = formattedValue.split(" ");
  const [numericPart, suffix] = parseSuffixedNumber(value_);
  const [integerPart, decimalPart] = parseDecimalNumber(
    numericPart ? numericPart.toString() : ""
  );

  return {
    value: value_,
    numericPart,
    integerPart,
    decimalPart,
    suffix,
    unit,
    isSmallAmount,
    // No tooltip when the short form is the same as the full value.
    fullValue: fullValue === formattedValue ? undefined : fullValue,
  };
}

function MetricLayout({
  children,
  isSecondary,
  compact,
}: {
  children: React.ReactNode;
  compact?: boolean;
  isSecondary?: boolean;
}) {
  return (
    <div
      className={cn(
        {
          "text-lg sm:text-xl lg:text-sm xl:text-xl": compact,
          "text-lg lg:text-2xl": !compact,
        },
        {
          "text-sm text-contentSecondary-light dark:text-contentSecondary-dark lg:text-base":
            isSecondary,
        }
      )}
    >
      {children}
    </div>
  );
}

/**
 * Shows the full value in a tooltip when the card shows a shorter form of
 * it, for example "3.04B".
 */
function FullValueTooltip({
  fullValue,
  children,
}: {
  fullValue?: string;
  children: ReactNode;
}) {
  if (!fullValue) {
    return <>{children}</>;
  }

  return (
    <Tooltip>
      <TooltipTrigger className="cursor-default text-left">
        {children}
      </TooltipTrigger>
      <TooltipContent>{fullValue}</TooltipContent>
    </Tooltip>
  );
}

function Metric({
  primary,
  secondary,
  compact,
  skeletonWidth = "60%",
}: MetricProp & {
  compact?: boolean;
  skeletonWidth?: number | string;
}) {
  const hasSecondary = secondary !== undefined;
  const {
    value,
    numberFormatOpts,
    type = "standard",
    unit,
    byteUnit,
  } = primary;
  const parsedMetric = parseMetricValue(value ?? 0, {
    type,
    compact,
    numberFormatOpts,
    unit,
    byteUnit,
  });

  const isValueSet = value !== undefined;
  // The placeholder must use the same text as the animated value. If it is
  // wider, it pushes the unit out of the card and the card cuts it.
  const formatDisplayedValue = (v: number) =>
    type === "days"
      ? formatDayCount(Math.round(v))
      : `${formatNumber(
          v.toFixed(parsedMetric.decimalPart?.length ?? 0),
          "standard",
          // A small amount shows all its significant digits.
          parsedMetric.isSmallAmount
            ? { maximumFractionDigits: parsedMetric.decimalPart?.length }
            : undefined
        )}${parsedMetric.suffix ?? ""}`;
  const valueProps = useSpring({
    value: parsedMetric.numericPart,
    from: { value: 0 },
    cancel: !isValueSet,
  });

  return (
    <ContentReveal isLoading={!isValueSet}>
      {isValueSet ? (
        // The value and its unit are in the flow of the card, so that a card
        // can be as wide as its value.
        <div className="flex items-baseline gap-1 whitespace-nowrap dark:text-warmGray-50">
          <MetricLayout compact={compact}>
            {value === null ? (
              // The value is not known.
              <span className="text-contentTertiary-light dark:text-contentTertiary-dark">
                N/A
              </span>
            ) : (
              <FullValueTooltip fullValue={parsedMetric.fullValue}>
                {/* The invisible placeholder has the largest width of the
                    value while it animates, so that the unit does not move.
                    The animated value is on the placeholder. */}
                <span className="grid">
                  <span
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1"
                  >
                    {createPlaceholder(
                      formatDisplayedValue(parsedMetric.numericPart)
                    )}
                  </span>
                  <animated.span className="col-start-1 row-start-1">
                    {valueProps.value.to(formatDisplayedValue)}
                  </animated.span>
                </span>
              </FullValueTooltip>
            )}
          </MetricLayout>
          {value !== null && parsedMetric.unit && (
            <div
              className={cn(
                "text-xs text-contentSecondary-light dark:text-contentSecondary-dark",
                { "sm:text-sm": !compact && !hasSecondary }
              )}
            >
              {parsedMetric.unit}
            </div>
          )}
          {value !== null && secondary && (
            <div className="text-xs text-contentTertiary-light dark:text-contentTertiary-dark">
              ({formatSecondaryValue(secondary)}
              {secondary.label ? ` ${secondary.label}` : ""})
            </div>
          )}
        </div>
      ) : (
        // The skeleton has the line height of the value, so that the card
        // keeps its height when the value loads.
        <MetricLayout compact={compact}>
          <Skeleton height={20} width={skeletonWidth} />
        </MetricLayout>
      )}
    </ContentReveal>
  );
}

export const MetricCard: FC<MetricCardProps> = function ({
  name,
  compact = false,
  metric,
  secondaryValue,
  isSecondaryValueLoading = false,
  skeletonOpts,
  description,
  breakdown,
  footer,
  className,
  badge,
}) {
  const isValueSet = metric?.primary.value !== undefined;
  // A card with a bar (a footer) uses less space, so that it is not much
  // higher than the cards without a bar.
  const hasBar = !!footer;

  return (
    <Card compact={compact} dense={hasBar} className={className}>
      <div
        className={cn(
          {
            "sm:gap-2": !compact && !hasBar,
            "sm:gap-1": compact || hasBar,
          },
          // The card is as high as the highest card of its row. The footer
          // goes to the bottom, so that the bars of a row are at the same
          // height.
          "flex h-full flex-col gap-1",
          // The content does not go out of the card. The clip box goes 10px
          // into the padding of the card, so that a dot at an end of a bar
          // is not cut: the dot button of MetricRangeBar (h-5 w-5) goes 10px
          // past the end of the bar. The smallest padding of Card is 12px
          // (p-3), so the clip box stays 2px inside the card.
          "relative -mx-2.5 overflow-hidden px-2.5"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-1.5",
            "text-sm font-semibold text-contentSecondary-light dark:text-contentSecondary-dark",
            { "sm:text-sm": !compact }
          )}
        >
          <ContentReveal as="span" isLoading={name == null}>
            {name ?? <Skeleton width={80} height={20} />}
          </ContentReveal>
          {/* The help icon is right after the name. */}
          {name !== undefined && description && (
            <HelpIcon description={description} />
          )}
          {name !== undefined && badge}
        </div>
        {metric && (
          <Metric
            {...metric}
            compact={compact}
            skeletonWidth={skeletonOpts?.primaryWidth}
          />
        )}
        {(isSecondaryValueLoading ||
          (secondaryValue !== undefined &&
            secondaryValue !== null &&
            isValueSet)) && (
          <ContentReveal
            isLoading={isSecondaryValueLoading}
            className="text-sm text-contentSecondary-light dark:text-contentSecondary-dark"
          >
            {isSecondaryValueLoading ? (
              <Skeleton
                height={16}
                width={skeletonOpts?.secondaryWidth ?? "45%"}
              />
            ) : (
              secondaryValue
            )}
          </ContentReveal>
        )}
        {breakdown &&
          (isValueSet ? (
            <ContentReveal className="mt-2">
              <MetricBreakdown {...breakdown} />
            </ContentReveal>
          ) : (
            <div className="mt-2">
              <MetricBreakdownSkeleton />
            </div>
          ))}
        {footer && <div className="mt-auto">{footer}</div>}
      </div>
    </Card>
  );
};
