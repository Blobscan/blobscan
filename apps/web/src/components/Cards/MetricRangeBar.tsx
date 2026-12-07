import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { formatShare } from "~/utils";
import { formatAmount } from "./MetricProgressBar";
import type { MetricProgressBarType } from "./MetricProgressBar";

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
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

function toPosition(value: number, total: number) {
  return total > 0 ? Math.min(Math.max(value / total, 0), 1) : 0;
}

// A label of an end goes to the outer side of the band. Near an end of the
// scale, it goes to the inner side, so that it stays on the card.
const OUTER_LABEL_LIMIT = 0.25;

const LABEL_CLASS_NAME =
  "absolute bottom-1 cursor-default whitespace-nowrap text-[11px] leading-none text-contentSecondary-light dark:text-contentSecondary-dark";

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
      </span>{" "}
      ({formatShare(amount, total)})
    </TooltipContent>
  );

  const endLabel = (end: MetricRangeBarEnd, isMin: boolean) => {
    const endPosition = isMin ? minPosition : maxPosition;
    const isOuter = isMin
      ? endPosition >= OUTER_LABEL_LIMIT
      : endPosition <= 1 - OUTER_LABEL_LIMIT;
    // A label on the left of its end moves back by its full width.
    const isLeft = isMin === isOuter;
    const left = (isMin ? bandStart : bandEnd).value.to((v) => `${v * 100}%`);

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <animated.button
            type="button"
            className={cn(
              LABEL_CLASS_NAME,
              isLeft ? "-translate-x-full pr-1" : "pl-1"
            )}
            style={{ left }}
          >
            {end.label}{" "}
            <span className="font-medium text-content-light dark:text-content-dark">
              {formatShare(end.value, total)}
            </span>
          </animated.button>
        </TooltipTrigger>
        {end.tooltip ?? amountTooltip(end.label, end.value)}
      </Tooltip>
    );
  };

  return (
    <div className="flex flex-col">
      {range && (
        <div className="relative h-5">
          {endLabel(range.min, true)}
          {endLabel(range.max, false)}
        </div>
      )}
      <div
        className="relative h-2 w-full rounded-md bg-black/5 dark:bg-white/10"
        role="group"
        aria-label={ariaLabel}
      >
        {range && (
          <animated.div
            aria-hidden="true"
            data-testid="range-band"
            className="absolute inset-y-0 min-w-[2px] rounded-md bg-primary-300 dark:bg-primary-500"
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
              <span className="block h-3.5 w-3.5 rounded-full border-2 border-surface-light bg-primary-700 transition-transform group-hover:scale-125 dark:border-surface-dark dark:bg-primary-300" />
            </animated.button>
          </TooltipTrigger>
          {amountTooltip(valueLabel, value)}
        </Tooltip>
      </div>
      <div className="mt-1.5 flex justify-between whitespace-nowrap text-[11px] text-hint-light dark:text-hint-dark">
        <span>0</span>
        <span>
          {formatAmount(total, type, "short")}
          {type === "count" && unit && ` ${unit}`}
        </span>
      </div>
    </div>
  );
};
