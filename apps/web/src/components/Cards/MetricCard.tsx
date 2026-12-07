import type { FC, ReactNode } from "react";
import { animated, useSpring } from "@react-spring/web";
import cn from "classnames";

import "react-loading-skeleton/dist/skeleton.css";
import Skeleton from "react-loading-skeleton";

import { prettyFormatWei } from "@blobscan/eth-format";

import { ContentReveal } from "~/components/ContentReveal";
import { HelpIcon } from "~/components/HelpIcon";
import {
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
  const isHugeNumber = value > 1e9;
  const inputMode = compact ? "compact" : "standard";
  const mode = isHugeNumber ? "compact" : inputMode;
  let formattedValue: string;

  switch (type) {
    case "bytes":
      formattedValue = formatBytes(value, { unit: byteUnit });
      break;
    case "ethereum":
      formattedValue = prettyFormatWei(value, {
        numberFormatOpts: { notation: "standard", ...numberFormatOpts },
      });
      break;
    case "fiat":
      formattedValue = `${formatNumber(value, mode, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        ...numberFormatOpts,
      })} USD`;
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

function Metric({
  primary,
  secondary,
  compact,
  skeletonWidth = "60%",
}: MetricProp & { compact?: boolean; skeletonWidth?: number | string }) {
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
      : `${formatNumber(v.toFixed(parsedMetric.decimalPart?.length ?? 0))}${
          parsedMetric.suffix ?? ""
        }`;
  const valueProps = useSpring({
    value: parsedMetric.numericPart,
    from: { value: 0 },
    cancel: !isValueSet,
  });

  return (
    <ContentReveal isLoading={!isValueSet}>
      {isValueSet ? (
        <div className="flex gap-2 dark:text-warmGray-50">
          <MetricLayout compact={compact}>
            {value === null ? (
              "N/A"
            ) : (
              <animated.div>
                {valueProps.value.to(formatDisplayedValue)}
              </animated.div>
            )}
          </MetricLayout>
          {value !== null && (
            <div className="absolute flex items-end  gap-1">
              {/* Render an invisible component that fills the maximum space the metric value is going
            to take up to prevent the metric unit from jumping around when the metric value animation
            is running
            */}
              <div className="invisible">
                <MetricLayout compact={compact}>
                  {createPlaceholder(
                    formatDisplayedValue(parsedMetric.numericPart)
                  )}
                </MetricLayout>
              </div>
              <div
                className={cn(
                  "relative left-0.5 text-xs text-contentSecondary-light dark:text-contentSecondary-dark md:left-0",
                  { " sm:text-xs": compact },
                  { " sm:text-sm": !compact },
                  { "bottom-1": !hasSecondary },
                  { "bottom-0.5 text-xs": hasSecondary }
                )}
              >
                {parsedMetric?.unit}
              </div>
              {secondary && (
                <div className="relative bottom-1 text-xs text-contentTertiary-light dark:text-contentTertiary-dark">
                  ({formatSecondaryValue(secondary)}
                  {secondary.label ? ` ${secondary.label}` : ""})
                </div>
              )}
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

  return (
    <Card compact={compact} className={className}>
      <div
        className={cn(
          {
            "sm:gap-2": !compact,
            "sm:gap-1": compact,
          },
          // The card is as high as the highest card of its row. The footer
          // goes to the bottom, so that the bars of a row are at the same
          // height.
          "flex h-full flex-col gap-1",
          "relative overflow-hidden"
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
