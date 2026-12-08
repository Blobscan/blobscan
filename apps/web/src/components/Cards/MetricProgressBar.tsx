import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";
import Skeleton from "react-loading-skeleton";

import { findBestUnit, formatWei, prettyFormatWei } from "@blobscan/eth-format";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import {
  findBestBytesUnit,
  findDisplayEthUnit,
  formatBytes,
  formatBytesInWords,
  formatFiat,
  formatNumber,
  formatShare,
} from "~/utils";
import { BarMarkerLabels, BarMarkerLine } from "./BarMarker";
import { BarScale } from "./BarScale";
import {
  ACTIVE_ITEM_CLASS_NAME,
  ACTIVE_SEGMENT_CLASS_NAME,
  BAR_FILL_CLASS_NAME,
  BAR_TRACK_CLASS_NAME,
  clampFraction,
  SEGMENT_BUTTON_CLASS_NAME,
  SEGMENT_CLASS_NAME,
  useActivePart,
} from "./bar-segments";

export type MetricProgressBarProps = {
  /** The amount used. */
  value: number;
  /** The amount available. The bar is full when the value is equal to it. */
  total: number;
  /**
   * "count" (the default) shows the amounts as numbers with the unit after
   * them. "bytes" shows each amount in the best byte unit, for example
   * "1.2 GiB".
   */
  type?: MetricProgressBarType;
  /** The unit of a count, for example "blobs". Not used with "bytes". */
  unit?: string;
  /**
   * Reference amounts that markers show, for example a target, or the lowest
   * and the highest values. The label of a marker shows its short amount,
   * and its tooltip shows the full amount and its share of the total. Two
   * near labels go to the outer sides of their lines.
   */
  markers?: readonly MetricProgressBarMarker[];
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

/**
 * "ethereum" shows an amount of wei in its best unit, for example "12 Gwei".
 * "fiat" shows an amount of USD, for example "$4.81K".
 */
export type MetricProgressBarType = "count" | "bytes" | "ethereum" | "fiat";

export type MetricProgressBarMarker = {
  label: string;
  value: number;
  /**
   * The content of the tooltip of the label. It shows the full amount and
   * its share if not given.
   */
  tooltip?: ReactNode;
  /**
   * True to also show the used amount as a share of this marker in the
   * tooltip of the used segment, for example "6.5% of target".
   */
  isUsedCompared?: boolean;
};

type Segment = "used" | "unused";

const SMALL_AMOUNT_SIGNIFICANT_DIGITS = 3;

/**
 * The text of an amount. A short amount is under the bar or in a label, with
 * the short name of its unit. A full amount is in a tooltip, with the name of
 * its unit written out. All the bytes of one bar use the byte unit of its
 * total, for example "0.8 GiB" and "3.1 GiB", not "800 MiB" and "3.1 GiB".
 */
export function formatAmount(
  amount: number,
  type: MetricProgressBarType,
  length: "short" | "full",
  { unit, total }: { unit?: string; total?: number } = {}
) {
  if (type === "bytes") {
    const byteUnit = total !== undefined ? findBestBytesUnit(total) : undefined;

    return length === "short"
      ? formatBytes(amount, { decimals: 1, unit: byteUnit })
      : formatBytesInWords(amount, { decimals: 2, unit: byteUnit });
  }

  if (type === "ethereum") {
    if (length === "full") {
      return formatWei(Math.round(amount));
    }

    // The short amount uses the same unit as a metric card. Thus a large
    // amount in wei shows in Gwei, for example "0.034 Gwei" and not
    // "34.007M wei".
    const toUnit = findDisplayEthUnit(amount);
    const isSmallAmount = toUnit !== findBestUnit(amount);

    return prettyFormatWei(amount, {
      toUnit,
      numberFormatOpts: isSmallAmount
        ? {
            notation: "standard",
            maximumSignificantDigits: SMALL_AMOUNT_SIGNIFICANT_DIGITS,
          }
        : undefined,
    });
  }

  if (type === "fiat") {
    return length === "short"
      ? `$${formatNumber(amount, "compact")}`
      : formatFiat(amount, { maximumFractionDigits: 2 });
  }

  const formatted =
    length === "short" ? formatNumber(amount, "compact") : formatNumber(amount);

  return length === "full" && unit ? `${formatted} ${unit}` : formatted;
}

// The unused segment ends at the total. Thus the total amount under the bar
// makes the unused segment active.
const TOTAL_AMOUNT_SEGMENT: Segment = "unused";

/**
 * A bar of two segments: the used part and the unused part of a total. Under
 * the bar is the total. The bar starts at 0, so the scale does not show it.
 * When the pointer is on a segment or on the total, only that segment grows
 * a little. A tooltip then shows the full amount.
 */
export const MetricProgressBar: FC<MetricProgressBarProps> = function ({
  value,
  total,
  type = "count",
  unit,
  markers = [],
  ariaLabel,
}) {
  const { activePart, activeProps } = useActivePart<Segment>();
  const unused = Math.max(total - value, 0);
  const usedPercentage = useAnimatedPercentage(value, total);
  const placedMarkers =
    total > 0
      ? markers.map((marker) => ({
          ...marker,
          position: clampFraction(marker.value / total),
        }))
      : [];

  const amountTooltip = (heading: string, amount: number, withShare = true) => (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatAmount(amount, type, "full", { unit, total })}
      </span>
      {withShare && ` (${formatShare(amount, total)})`}
    </TooltipContent>
  );
  const usedTooltip = (
    <TooltipContent heading="Used">
      <span className="text-content-light dark:text-content-dark">
        {formatAmount(value, type, "full", { unit, total })}
      </span>{" "}
      ({formatShare(value, total)})
      {markers
        .filter((marker) => marker.isUsedCompared)
        .map((marker) => (
          <div key={marker.label}>
            {formatShare(value, marker.value)} of {marker.label.toLowerCase()}
          </div>
        ))}
    </TooltipContent>
  );

  const segmentClassName = (segment: Segment) =>
    cn(
      SEGMENT_CLASS_NAME,
      segment === "used"
        ? cn("rounded-l-md", BAR_FILL_CLASS_NAME)
        : cn("rounded-r-md", BAR_TRACK_CLASS_NAME),
      {
        "rounded-r-md": segment === "used" && unused === 0,
        "rounded-l-md": segment === "unused" && value === 0,
        [ACTIVE_SEGMENT_CLASS_NAME]: activePart === segment,
      }
    );

  const amountClassName = (segment: Segment) =>
    cn("cursor-default rounded px-1 py-px transition-colors", {
      [ACTIVE_ITEM_CLASS_NAME]: activePart === segment,
    });

  return (
    <div className="flex flex-col">
      <BarMarkerLabels
        markers={placedMarkers.map((marker) => ({
          label: marker.label,
          value: formatAmount(marker.value, type, "short", { total }),
          position: marker.position,
          tooltip: marker.tooltip ?? amountTooltip(marker.label, marker.value),
        }))}
      />
      <div
        className="relative flex h-2 w-full"
        role="group"
        aria-label={ariaLabel}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <animated.button
              type="button"
              aria-label="Used"
              className={cn(SEGMENT_BUTTON_CLASS_NAME, "shrink-0")}
              // A value larger than the total fills the bar. A wider segment
              // goes out of the card, and its tooltip moves with it.
              style={{
                width: usedPercentage.value.to(
                  (v) => `${clampFraction(v) * 100}%`
                ),
              }}
              {...activeProps("used")}
            >
              <span
                data-active={activePart === "used"}
                className={segmentClassName("used")}
              />
            </animated.button>
          </TooltipTrigger>
          {usedTooltip}
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            aria-label="Unused"
            className={cn(SEGMENT_BUTTON_CLASS_NAME, "min-w-0 flex-1")}
            {...activeProps("unused")}
          >
            <span
              data-active={activePart === "unused"}
              className={segmentClassName("unused")}
            />
          </TooltipTrigger>
          {amountTooltip("Unused", unused)}
        </Tooltip>
        {placedMarkers.map((marker) => (
          <BarMarkerLine key={marker.label} position={marker.position} />
        ))}
      </div>
      <BarScale
        total={
          <Tooltip placement="bottom">
            <TooltipTrigger
              // The negative margin puts the text at the end of the bar. The
              // padding is only for the background of the active total.
              className={cn(amountClassName(TOTAL_AMOUNT_SEGMENT), "-mr-1")}
              {...activeProps(TOTAL_AMOUNT_SEGMENT)}
            >
              {formatAmount(total, type, "short", { total })}
            </TooltipTrigger>
            {amountTooltip("Total", total, false)}
          </Tooltip>
        }
      />
    </div>
  );
};

/**
 * The skeleton of a progress bar or a range bar while the data loads. It has
 * no line of marker labels.
 */
export const MetricProgressBarSkeleton: FC = function () {
  return (
    <div className="flex flex-col">
      {/* Each skeleton container has the height of the content that it
          replaces. The skeleton adds a line break, which is otherwise as
          high as a line of text. */}
      <Skeleton height={8} containerClassName="flex h-2" />
      <Skeleton
        width={120}
        height={14}
        containerClassName="mt-1 flex h-4 items-center"
      />
    </div>
  );
};
