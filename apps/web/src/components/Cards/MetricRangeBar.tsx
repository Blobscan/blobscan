import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { formatShare } from "~/utils";
import { BarMarkerLabels } from "./BarMarker";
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

/**
 * A scale from 0 to a total, with a band from the lowest to the highest
 * value, and a dot for one value, for example the average. It shows where
 * the value is between the two ends of the range. The labels of the ends are
 * above the bar, and the value out of the total is under it.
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
  const valueTooltip = amountTooltip(valueLabel, value);

  return (
    <div className="flex flex-col">
      {range && (
        <BarMarkerLabels
          markers={[range.min, range.max].map((end, i) => ({
            label: `${end.label} ${formatShare(end.value, total)}`,
            position: i === 0 ? minPosition : maxPosition,
            tooltip: end.tooltip ?? amountTooltip(end.label, end.value),
          }))}
        />
      )}
      <div
        className="relative h-2 w-full rounded-md bg-primary-200 dark:bg-primary-800"
        role="group"
        aria-label={ariaLabel}
      >
        {range && (
          <animated.div
            aria-hidden="true"
            data-testid="range-band"
            className="absolute inset-y-0 rounded-md bg-primary-400 dark:bg-primary-600"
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
              <span className="block h-3 w-3 rounded-full border-2 border-surface-light bg-primary-700 transition-transform group-hover:scale-125 dark:border-surface-dark dark:bg-primary-300" />
            </animated.button>
          </TooltipTrigger>
          {valueTooltip}
        </Tooltip>
      </div>
      <div className="mt-1.5 flex items-center gap-0.5 whitespace-nowrap text-xs text-contentSecondary-light dark:text-contentSecondary-dark">
        <Tooltip placement="bottom">
          <TooltipTrigger className="cursor-default rounded px-1 py-px text-content-light dark:text-warmGray-50">
            {formatAmount(value, type, "short")}
          </TooltipTrigger>
          {valueTooltip}
        </Tooltip>
        /<span className="px-1">{formatAmount(total, type, "short")}</span>
        {type === "count" && unit}
      </div>
    </div>
  );
};
