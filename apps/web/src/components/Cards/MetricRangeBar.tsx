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
  /** The content of the tooltip of the label. It shows the amount if not given. */
  tooltip?: ReactNode;
};

export type MetricRangeBarProps = {
  /** The value that the dot shows, for example an average. */
  value: number;
  /** The text of the value in its tooltip, for example "Average". */
  valueLabel: string;
  /** The lowest and the highest values. The band goes from one to the other. */
  range?: { min: MetricRangeBarEnd; max: MetricRangeBarEnd };
  /** The end of the scale. The scale starts at 0. */
  total: number;
  /** See MetricProgressBar. */
  type?: MetricProgressBarType;
  /** The unit of a count, for example "blobs". Not used with "bytes". */
  unit?: string;
  /**
   * What the labels of the ends show. "share" (the default) shows the share
   * of the total, which is the place on the scale. "amount" shows the short
   * amount, for a scale whose share has no meaning of its own. Only "share"
   * shows the share in the tooltips.
   */
  labelFormat?: MetricRangeBarLabelFormat;
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

export type MetricRangeBarLabelFormat = "share" | "amount";

function toPosition(value: number, total: number) {
  return total > 0 ? Math.min(Math.max(value / total, 0), 1) : 0;
}

// A label of an end goes to the outer side of the band. Near an end of the
// scale, it goes to the inner side, so that it stays on the card.
const OUTER_LABEL_LIMIT = 0.25;

/**
 * A scale from 0 to a total, with a band from the lowest to the highest
 * value, and a dot for one value, for example the average. It shows where
 * the value is between the two ends of the range. The labels of the ends are
 * above the ends of the band and show their shares of the total, which are
 * short and are the places on the scale. Their tooltips show the amounts. The
 * ends of the scale are under the bar.
 */
export const MetricRangeBar: FC<MetricRangeBarProps> = function ({
  value,
  valueLabel,
  range,
  total,
  type = "count",
  unit,
  labelFormat = "share",
  ariaLabel,
}) {
  const position = toPosition(value, total);
  const minPosition = range ? toPosition(range.min.value, total) : position;
  const maxPosition = range ? toPosition(range.max.value, total) : position;
  const dot = useAnimatedPercentage(position, 1);
  const bandStart = useAnimatedPercentage(minPosition, 1);
  const bandEnd = useAnimatedPercentage(maxPosition, 1);

  const amountTooltip = (heading: string, amount: number) => (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatAmount(amount, type, "full", unit)}
      </span>
      {labelFormat === "share" && ` (${formatShare(amount, total)})`}
    </TooltipContent>
  );

  const endMarker = (end: MetricRangeBarEnd, isMin: boolean) => {
    const endPosition = isMin ? minPosition : maxPosition;
    const isOuter = isMin
      ? endPosition >= OUTER_LABEL_LIMIT
      : endPosition <= 1 - OUTER_LABEL_LIMIT;

    return {
      label: end.label,
      value:
        labelFormat === "share"
          ? formatShare(end.value, total)
          : formatAmount(end.value, type, "short"),
      position: endPosition,
      tooltip: end.tooltip ?? amountTooltip(end.label, end.value),
      // "end" puts the label on the left of its end.
      align: isMin === isOuter ? ("end" as const) : ("start" as const),
    };
  };

  return (
    <div className="flex flex-col">
      {/* The line of the labels is always there, so that the bar is at the
          same height as the bars of the other cards. */}
      <BarMarkerLabels
        markers={
          range ? [endMarker(range.min, true), endMarker(range.max, false)] : []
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
      <BarScale
        total={
          <span className="px-1">
            {formatAmount(total, type, "short")}
            {type === "count" && unit && ` ${unit}`}
          </span>
        }
      />
    </div>
  );
};
