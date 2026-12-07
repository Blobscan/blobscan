import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { formatShare } from "~/utils";
import { BarMarkerLabels } from "./BarMarker";
import { BarScale } from "./BarScale";
import { formatAmount } from "./MetricProgressBar";
import type { MetricProgressBarType } from "./MetricProgressBar";
import { BAR_FILL_CLASS_NAME, BAR_TRACK_CLASS_NAME } from "./bar-segments";

export type MetricRangeBarEnd = {
  /** The text of the label of the end, for example "Min". */
  label: string;
  value: number;
  /**
   * A line under the amount in the tooltip of the end, for example the date
   * of the value.
   */
  detail?: string;
  /** The content of the tooltip of the label. It shows the amount if not given. */
  tooltip?: ReactNode;
};

export type MetricRangeBarProps = {
  /** The value that the dot shows, for example an average. */
  value: number;
  /** The text of the value in its tooltip, for example "Average". */
  valueLabel: string;
  /** The lowest and the highest values. */
  range?: { min: MetricRangeBarEnd; max: MetricRangeBarEnd };
  /**
   * The end of a scale that starts at 0. A band then goes from the lowest to
   * the highest value. Without a total, the scale goes from the lowest to the
   * highest value, and the bar fills up to the dot.
   */
  total?: number;
  /** See MetricProgressBar. */
  type?: MetricProgressBarType;
  /** The unit of a count, for example "blobs". Not used with "bytes". */
  unit?: string;
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

function toPosition(value: number, start: number, end: number) {
  return end > start
    ? Math.min(Math.max((value - start) / (end - start), 0), 1)
    : 0;
}

// A label of an end goes to the outer side of the band. Near an end of the
// scale, it goes to the inner side, so that it stays on the card.
const OUTER_LABEL_LIMIT = 0.25;

const SCALE_AMOUNT_CLASS_NAME =
  "cursor-default rounded px-1 py-px transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800";

/**
 * A bar that shows where one value, for example the average, is between the
 * lowest and the highest values. The dot shows the value.
 *
 * With a total, the scale goes from 0 to the total. A band goes from the
 * lowest to the highest value, and the labels of its ends are above the bar.
 * Their tooltips show the full amounts and their shares of the total.
 *
 * Without a total, the lowest value is at the left end of the bar and the
 * highest value is at the right end. Their amounts are under the bar, and
 * their tooltips show the full amounts and their details, for example dates.
 */
export const MetricRangeBar: FC<MetricRangeBarProps> = function ({
  value,
  valueLabel,
  range,
  total,
  type = "count",
  unit,
  ariaLabel,
}) {
  const isScaledToRange = total === undefined;
  const start = isScaledToRange ? range?.min.value ?? value : 0;
  const end = isScaledToRange ? range?.max.value ?? value : total;
  const position = toPosition(value, start, end);
  const minPosition = range ? toPosition(range.min.value, start, end) : 0;
  const maxPosition = range ? toPosition(range.max.value, start, end) : 0;
  const dot = useAnimatedPercentage(position, 1);
  const bandStart = useAnimatedPercentage(isScaledToRange ? 0 : minPosition, 1);
  const bandEnd = useAnimatedPercentage(
    isScaledToRange ? position : maxPosition,
    1
  );

  const amountTooltip = (heading: string, amount: number, detail?: string) => (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatAmount(amount, type, "full", { unit, total: end })}
      </span>
      {!isScaledToRange && ` (${formatShare(amount, end)})`}
      {detail && <div>{detail}</div>}
    </TooltipContent>
  );
  const endTooltip = (rangeEnd: MetricRangeBarEnd) =>
    rangeEnd.tooltip ??
    amountTooltip(rangeEnd.label, rangeEnd.value, rangeEnd.detail);

  const endMarker = (rangeEnd: MetricRangeBarEnd, isMin: boolean) => {
    const endPosition = isMin ? minPosition : maxPosition;
    const isOuter = isMin
      ? endPosition >= OUTER_LABEL_LIMIT
      : endPosition <= 1 - OUTER_LABEL_LIMIT;

    return {
      label: rangeEnd.label,
      value: formatAmount(rangeEnd.value, type, "short", { total: end }),
      position: endPosition,
      tooltip: endTooltip(rangeEnd),
      // "end" puts the label on the left of its end.
      align: isMin === isOuter ? ("end" as const) : ("start" as const),
    };
  };

  const scaleAmount = (rangeEnd: MetricRangeBarEnd, isMin: boolean) => (
    <Tooltip placement="bottom">
      <TooltipTrigger
        aria-label={rangeEnd.label}
        // The negative margin puts the text at the end of the bar. The
        // padding is only for the background of the active amount.
        className={cn(SCALE_AMOUNT_CLASS_NAME, isMin ? "-ml-1" : "-mr-1")}
      >
        {formatAmount(rangeEnd.value, type, "short", { total: end })}
      </TooltipTrigger>
      {endTooltip(rangeEnd)}
    </Tooltip>
  );

  return (
    <div className="flex flex-col">
      {/* The line of the labels is always there, so that the bar is at the
          same height as the bars of the other cards. */}
      <BarMarkerLabels
        markers={
          range && !isScaledToRange
            ? [endMarker(range.min, true), endMarker(range.max, false)]
            : []
        }
      />
      <div
        className={cn("relative h-2 w-full rounded-md", BAR_TRACK_CLASS_NAME)}
        role="group"
        aria-label={ariaLabel}
      >
        {range && (
          <animated.div
            aria-hidden="true"
            data-testid="range-band"
            className={cn(
              "absolute inset-y-0 min-w-[2px] rounded-md",
              BAR_FILL_CLASS_NAME
            )}
            style={{
              left: bandStart.value.to((v) => `${v * 100}%`),
              right: bandEnd.value.to((v) => `${(1 - v) * 100}%`),
            }}
          />
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <animated.button
              type="button"
              aria-label={valueLabel}
              // The button is larger than the dot, so that it is easy to
              // point at.
              className="group absolute top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-default items-center justify-center rounded-full"
              style={{ left: dot.value.to((v) => `${v * 100}%`) }}
            >
              <span className="block h-3.5 w-3.5 rounded-full border-[3px] border-primary-700 bg-surface-light transition-transform group-hover:scale-125 dark:border-primary-300 dark:bg-surface-dark" />
            </animated.button>
          </TooltipTrigger>
          {amountTooltip(valueLabel, value)}
        </Tooltip>
      </div>
      {isScaledToRange ? (
        range && (
          <BarScale
            start={scaleAmount(range.min, true)}
            total={scaleAmount(range.max, false)}
          />
        )
      ) : (
        <BarScale
          total={
            <span>{formatAmount(end, type, "short", { total: end })}</span>
          }
        />
      )}
    </div>
  );
};
