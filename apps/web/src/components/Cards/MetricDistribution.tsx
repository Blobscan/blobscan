import type { CSSProperties, FC } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";
import Skeleton from "react-loading-skeleton";

import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { formatNumber, formatShare } from "~/utils";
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
  /**
   * A short text of the value for the legend, for example "1.2 ETH". When it
   * is set, the legend shows it in place of the share, and the tooltip shows
   * the share.
   */
  legendValue?: string;
  /**
   * The full text of the value for the tooltip. The default is the value
   * with the unit of the bar.
   */
  tooltipValue?: string;
  /** An other form of the value, for example in USD, for the tooltip. */
  secondaryValue?: string;
  /**
   * True for a part that is not in the legend. Use it when the bar has too
   * many parts for the legend. The part keeps its segment and its tooltip,
   * and the legend shows the number of these parts.
   */
  isLegendHidden?: boolean;
};

export type MetricDistributionProps = {
  parts: MetricDistributionPart[];
  /** The unit of the values, for example "blobs". */
  unit: string;
  /** The text that a screen reader reads for the bar. */
  ariaLabel: string;
  /**
   * The amount of a full bar. The default is the sum of the parts, so the
   * parts fill the bar. With a larger total, the track shows after the
   * parts, for example for one part of a total.
   */
  total?: number;
  /**
   * True to show only the bar. Use it where the space is small, for example
   * in a row of a list. The tooltip of each segment still shows its value.
   */
  hideLegend?: boolean;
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
  sum: number;
  unit: string;
}> = function ({ part, sum, unit }) {
  return (
    <TooltipContent heading={part.label}>
      <span className="flex flex-col">
        <span className="text-content-light dark:text-content-dark">
          {part.tooltipValue ?? `${formatNumber(part.value)} ${unit}`}
        </span>
        {part.secondaryValue !== undefined && (
          <span className="text-contentSecondary-light dark:text-contentSecondary-dark">
            {part.secondaryValue}
          </span>
        )}
        {/* The legend shows the value, so the tooltip shows the share. */}
        {part.legendValue !== undefined && (
          <span className="text-contentSecondary-light dark:text-contentSecondary-dark">
            {formatShare(part.value, sum)} of the total
          </span>
        )}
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
      <PartTooltipContent part={part} sum={sum} unit={unit} />
    </Tooltip>
  );
};

// The legend shows its items on one line when it is 18rem wide or more. When
// it is narrower, for example with four bar cards on a line, it shows two
// items on each line: the basis of an item becomes very large, and its
// maximum width is half the legend less half the gap.
const LEGEND_CLASS_NAME = "mt-1.5 flex flex-wrap gap-1";
const LEGEND_ITEM_CLASS_NAME =
  "max-w-[calc(50%-0.125rem)] grow basis-[calc((18rem-100%)*999)]";

/**
 * A bar that divides a total into parts, with a legend under it. Each legend
 * item shows the name and the share of a part, or its legend value when the
 * part has one. After the items, the legend shows the number of the parts
 * that are not in it. When the pointer is on a segment or on its legend
 * item, the segment grows a little. A tooltip then shows the value of the
 * part.
 *
 * MetricBreakdown also divides a total into parts. It shows the value of each
 * part in its legend, and it has no hover effect. Use it when the values must
 * be visible at all times.
 */
export const MetricDistribution: FC<MetricDistributionProps> = function ({
  parts,
  unit,
  ariaLabel,
  total,
  hideLegend = false,
}) {
  const { activePart, activeProps } = useActivePart<number>();
  const sum =
    total ?? parts.reduce((partsSum, part) => partsSum + part.value, 0);
  const hiddenPartCount = parts.filter((part) => part.isLegendHidden).length;

  return (
    <div className="flex flex-col">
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
      </div>
      {!hideLegend && (
        <div className={LEGEND_CLASS_NAME}>
          {parts.map((part, i) =>
            part.isLegendHidden ? null : (
              <Tooltip key={part.label} placement="bottom">
                <TooltipTrigger
                  className={cn(
                    "flex cursor-default flex-col whitespace-nowrap rounded px-1 py-px text-left text-xs transition-colors",
                    LEGEND_ITEM_CLASS_NAME,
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
                    {part.legendValue ?? formatShare(part.value, sum)}
                  </span>
                </TooltipTrigger>
                <PartTooltipContent part={part} sum={sum} unit={unit} />
              </Tooltip>
            )
          )}
          {hiddenPartCount > 0 && (
            <span
              className={cn(
                "flex items-end whitespace-nowrap px-1 py-px text-xs text-contentTertiary-light dark:text-contentTertiary-dark",
                LEGEND_ITEM_CLASS_NAME
              )}
            >
              +{hiddenPartCount} more
            </span>
          )}
        </div>
      )}
    </div>
  );
};

/** The skeleton of a distribution while the data loads. */
export const MetricDistributionSkeleton: FC<{
  partCount: number;
}> = function ({ partCount }) {
  return (
    <div className="flex flex-col">
      {/* Each skeleton container has the height of the content that it
          replaces. The skeleton adds a line break, which is otherwise as
          high as a line of text. */}
      <Skeleton height={8} containerClassName="flex h-2" />
      <div className={LEGEND_CLASS_NAME}>
        {Array.from({ length: partCount }, (_, i) => (
          <div
            key={i}
            className={cn("flex flex-col px-1 py-px", LEGEND_ITEM_CLASS_NAME)}
          >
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
