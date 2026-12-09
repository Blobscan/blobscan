import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { BarMarkerLabels, BarMarkerLine } from "./BarMarker";
import { BarScale } from "./BarScale";
import { formatAmount } from "./MetricProgressBar";
import type { MetricProgressBarType } from "./MetricProgressBar";
import { BAR_TRACK_CLASS_NAME, clampFraction } from "./bar-segments";

export type MetricRangeBarEnd = {
  /** The text of the end in its tooltip, for example "Min". */
  label: string;
  value: number;
  /**
   * A line under the amount in the tooltip of the end, for example the date
   * of the value.
   */
  detail?: string;
};

export type MetricRangeBarMarker = {
  /** The text of the label, for example "Min avg". */
  label: string;
  value: number;
  /** The content of the tooltip of the label. */
  tooltip: ReactNode;
};

export type MetricRangeBarProps = {
  /** The value that the dot shows, for example an average. */
  value: number;
  /** The text of the value in its tooltip, for example "Average". */
  valueLabel: string;
  /** The lowest and the highest values: the ends of the bar. */
  range: { min: MetricRangeBarEnd; max: MetricRangeBarEnd };
  /**
   * Values that markers show on the bar, for example the lowest and the
   * highest averages of one period. The label of a marker is above the bar
   * and shows its short amount.
   */
  markers?: readonly MetricRangeBarMarker[];
  /**
   * True to show no amounts under the bar. Use it when markers show the
   * amounts of the ends.
   */
  hideScale?: boolean;
  /** See MetricProgressBar. */
  type?: MetricProgressBarType;
  /** The unit of a count, for example "blobs". Not used with "bytes". */
  unit?: string;
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

function toPosition(value: number, start: number, end: number) {
  return clampFraction((value - start) / (end - start));
}

// The part of the bar at each end where a marker label goes to the inner side
// of its line.
const EDGE_LABEL_LIMIT = 0.25;

const SCALE_AMOUNT_CLASS_NAME =
  "cursor-default rounded px-1 py-px transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800";

/**
 * A bar from the lowest to the highest value, with a dot at one value, for
 * example the average. The bar has no fill: it is not a part of a total. The
 * amounts of the ends are under the bar, and their tooltips show the full
 * amounts and their details, for example dates. Markers can show other
 * values on the bar, or the ends of the bar in place of the amounts under
 * it.
 *
 * When the lowest and the highest values are the same, the bar has no
 * length, so it is not shown.
 */
export const MetricRangeBar: FC<MetricRangeBarProps> = function ({
  value,
  valueLabel,
  range: { min, max },
  markers = [],
  hideScale = false,
  type = "count",
  unit,
  ariaLabel,
}) {
  const isFlat = max.value <= min.value;
  const position = isFlat ? 0 : toPosition(value, min.value, max.value);
  const dot = useAnimatedPercentage(position, 1);

  if (isFlat) {
    return null;
  }

  const placedMarkers = markers.map((marker) => ({
    ...marker,
    position: toPosition(marker.value, min.value, max.value),
  }));

  const amountTooltip = (heading: string, amount: number, detail?: string) => (
    <TooltipContent heading={heading}>
      <span className="text-content-light dark:text-content-dark">
        {formatAmount(amount, type, "full", { unit, total: max.value })}
      </span>
      {detail && <div>{detail}</div>}
    </TooltipContent>
  );

  const scaleAmount = (rangeEnd: MetricRangeBarEnd, isMin: boolean) => (
    <Tooltip placement="bottom">
      <TooltipTrigger
        aria-label={rangeEnd.label}
        // The negative margin puts the text at the end of the bar. The
        // padding is only for the background of the active amount.
        className={cn(SCALE_AMOUNT_CLASS_NAME, isMin ? "-ml-1" : "-mr-1")}
      >
        {formatAmount(rangeEnd.value, type, "short", { total: max.value })}
      </TooltipTrigger>
      {amountTooltip(rangeEnd.label, rangeEnd.value, rangeEnd.detail)}
    </Tooltip>
  );

  return (
    <div className="flex flex-col">
      <BarMarkerLabels
        markers={placedMarkers.map((marker) => ({
          label: marker.label,
          value: formatAmount(marker.value, type, "short", {
            total: max.value,
          }),
          position: marker.position,
          tooltip: marker.tooltip,
          // Near an end of the bar, the label goes to the inner side of its
          // line, so that it stays on the card.
          align:
            marker.position < EDGE_LABEL_LIMIT
              ? ("start" as const)
              : marker.position > 1 - EDGE_LABEL_LIMIT
              ? ("end" as const)
              : undefined,
        }))}
      />
      <div
        className={cn("relative h-2 w-full rounded-md", BAR_TRACK_CLASS_NAME)}
        role="group"
        aria-label={ariaLabel}
      >
        {placedMarkers.map((marker) => (
          <BarMarkerLine key={marker.label} position={marker.position} />
        ))}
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
      {!hideScale && (
        <BarScale
          start={scaleAmount(min, true)}
          total={scaleAmount(max, false)}
        />
      )}
    </div>
  );
};
