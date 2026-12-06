import type { CSSProperties, FC } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";
import Skeleton from "react-loading-skeleton";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { formatNumber, formatShare } from "~/utils";
import { BarMarkerLabel, BarMarkerLine } from "./BarMarker";
import type { BarMarkerProps } from "./BarMarker";
import {
  ACTIVE_ITEM_CLASS_NAME,
  ACTIVE_SEGMENT_CLASS_NAME,
  SEGMENT_BUTTON_CLASS_NAME,
  SEGMENT_CLASS_NAME,
  useActivePart,
} from "./bar-segments";
import type { ActiveProps } from "./bar-segments";

export type MetricDistributionPart = {
  label: string;
  /** The size of the part. The segment has its share of the sum. */
  value: number;
  /** The color of the segment and its legend dot, in light and dark mode. */
  color: { light: string; dark: string };
};

export type MetricDistributionProps = {
  parts: MetricDistributionPart[];
  /** The unit of the values, for example "blobs". */
  unit: string;
  /** A marker above the bar, for example an average. */
  marker?: BarMarkerProps;
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
};

// The color of a part comes from CSS variables. Tailwind finds a class only
// when the source has its full name. Thus a class cannot contain a color from
// the data, but it can contain a variable.
const PART_COLOR_CLASS_NAME =
  "bg-[var(--part-color)] dark:bg-[var(--part-color-dark)]";

function partColorStyle({ color }: MetricDistributionPart) {
  return {
    "--part-color": color.light,
    "--part-color-dark": color.dark,
  } as CSSProperties;
}

const PartTooltipContent: FC<{
  part: MetricDistributionPart;
  unit: string;
}> = function ({ part, unit }) {
  return (
    <TooltipContent heading={part.label}>
      <span className="text-content-light dark:text-content-dark">
        {formatNumber(part.value)} {unit}
      </span>
    </TooltipContent>
  );
};

type SegmentProps = {
  part: MetricDistributionPart;
  sum: number;
  unit: string;
  isFirst: boolean;
  isLast: boolean;
  isActive: boolean;
  activeProps: ActiveProps;
};

const Segment: FC<SegmentProps> = function ({
  part,
  sum,
  unit,
  isFirst,
  isLast,
  isActive,
  activeProps,
}) {
  const percentage = useAnimatedPercentage(part.value, sum);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <animated.button
          type="button"
          aria-label={part.label}
          className={cn(SEGMENT_BUTTON_CLASS_NAME, "shrink-0")}
          style={{ width: percentage.value.to((v) => `${v * 100}%`) }}
          {...activeProps}
        >
          <span
            data-active={isActive}
            className={cn(
              SEGMENT_CLASS_NAME,
              PART_COLOR_CLASS_NAME,
              "border-surface-light dark:border-surface-dark",
              {
                "rounded-l-md": isFirst,
                "rounded-r-md": isLast,
                "border-r-2": !isLast,
                [ACTIVE_SEGMENT_CLASS_NAME]: isActive,
              }
            )}
            style={partColorStyle(part)}
          />
        </animated.button>
      </TooltipTrigger>
      <PartTooltipContent part={part} unit={unit} />
    </Tooltip>
  );
};

/**
 * A bar that divides a total into parts, with a legend under it. Each legend
 * item shows the name and the share of a part. When the pointer is on a
 * segment or on its legend item, the segment grows a little. A tooltip then
 * shows the value of the part.
 *
 * MetricBreakdown also divides a total into parts. It shows the value of each
 * part in its legend, and it has no hover effect. Use it when the values must
 * be visible at all times.
 */
export const MetricDistribution: FC<MetricDistributionProps> = function ({
  parts,
  unit,
  marker,
  ariaLabel,
}) {
  const { activePart, activeProps } = useActivePart<number>();
  const sum = parts.reduce((total, part) => total + part.value, 0);

  return (
    <div className="flex flex-col">
      {marker && <BarMarkerLabel {...marker} />}
      {/* The segments are not clipped, so that a segment can grow. */}
      <div
        className="relative flex h-2 w-full rounded-md bg-neutral-200 dark:bg-neutral-700"
        role="group"
        aria-label={ariaLabel}
      >
        {sum > 0 &&
          parts.map((part, i) => (
            <Segment
              key={part.label}
              part={part}
              sum={sum}
              unit={unit}
              isFirst={i === 0}
              isLast={i === parts.length - 1}
              isActive={activePart === i}
              activeProps={activeProps(i)}
            />
          ))}
        {marker && <BarMarkerLine position={marker.position} />}
      </div>
      <div className="mt-2 flex justify-between gap-1">
        {parts.map((part, i) => (
          <Tooltip key={part.label} placement="bottom">
            <TooltipTrigger
              className={cn(
                "flex cursor-default flex-col whitespace-nowrap rounded px-1 py-0.5 text-left text-xs transition-colors",
                { [ACTIVE_ITEM_CLASS_NAME]: activePart === i }
              )}
              {...activeProps(i)}
            >
              <span className="flex items-center gap-1.5 text-contentSecondary-light dark:text-contentSecondary-dark">
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    PART_COLOR_CLASS_NAME
                  )}
                  style={partColorStyle(part)}
                />
                {part.label}
              </span>
              <span className="dark:text-warmGray-50">
                {formatShare(part.value, sum)}
              </span>
            </TooltipTrigger>
            <PartTooltipContent part={part} unit={unit} />
          </Tooltip>
        ))}
      </div>
    </div>
  );
};

/** The skeleton of a distribution while the data loads. */
export const MetricDistributionSkeleton: FC<{
  partCount: number;
  hasMarker?: boolean;
}> = function ({ partCount, hasMarker = false }) {
  return (
    <div className="flex flex-col">
      {hasMarker && <div className="h-5" />}
      {/* Each skeleton container has the height of the content that it
          replaces. The skeleton adds a line break, which is otherwise as
          high as a line of text. */}
      <Skeleton height={8} containerClassName="flex h-2" />
      <div className="mt-2 flex justify-between gap-1">
        {Array.from({ length: partCount }, (_, i) => (
          <div key={i} className="flex flex-col px-1 py-0.5">
            <Skeleton
              width={48}
              height={12}
              containerClassName="flex h-4 items-center"
            />
            <Skeleton
              width={32}
              height={12}
              containerClassName="flex h-4 items-center"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
