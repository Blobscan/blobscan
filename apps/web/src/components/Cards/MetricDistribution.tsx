import { useRef } from "react";
import type { CSSProperties, FC } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";
import Skeleton from "react-loading-skeleton";

import { Scrollable } from "~/components/Scrollable";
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
  /**
   * "wrap": the legend continues on more lines. This is the default. "row":
   * the legend stays on one line and scrolls when it has too many items.
   * When the pointer or the focus is on a segment, the legend moves to the
   * item of that segment. Use it for a bar with many parts.
   */
  legendLayout?: "wrap" | "row";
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
// A legend of one row is as wide as its items, and its container scrolls.
const LEGEND_ROW_CLASS_NAME = "mt-1.5 flex w-max gap-3";
const LEGEND_ITEM_CLASS_NAME =
  "max-w-[calc(50%-0.125rem)] grow basis-[calc((18rem-100%)*999)]";

/**
 * Moves a legend that is one row, so that all of an item shows. Only the
 * legend scrolls: scrollIntoView can also scroll the page.
 */
function showLegendItem(legend: HTMLElement | null, index: number) {
  const item = legend?.querySelector<HTMLElement>(
    `[data-part-index="${index}"]`
  );

  if (!legend || !item) {
    return;
  }

  const legendRect = legend.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  const itemStart = itemRect.left - legendRect.left + legend.scrollLeft;
  const isItemInView =
    itemRect.left >= legendRect.left && itemRect.right <= legendRect.right;

  if (isItemInView) {
    return;
  }

  const isMotionReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The item goes to the center of the legend.
  legend.scrollTo({
    left: Math.max(0, itemStart - (legendRect.width - itemRect.width) / 2),
    behavior: isMotionReduced ? "auto" : "smooth",
  });
}

/**
 * A bar that divides a total into parts, with a legend under it. Each legend
 * item shows the name and the share of a part, or its legend value when the
 * part has one. When the pointer is on a segment or on its legend item, the
 * segment grows a little. A tooltip then shows the value of the part.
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
  legendLayout = "wrap",
}) {
  const { activePart, activeProps } = useActivePart<number>();
  const legendRef = useRef<HTMLDivElement>(null);
  const isLegendRow = legendLayout === "row";
  // A segment also moves the legend to its item. A legend item does not: it
  // is already below the pointer.
  const segmentProps = (index: number): ActiveProps => {
    const props = activeProps(index);

    return {
      ...props,
      onMouseEnter: () => {
        props.onMouseEnter();
        showLegendItem(legendRef.current, index);
      },
      onFocus: () => {
        props.onFocus();
        showLegendItem(legendRef.current, index);
      },
    };
  };
  const sum =
    total ?? parts.reduce((partsSum, part) => partsSum + part.value, 0);

  const legendItems = parts.map((part, i) => (
    <Tooltip key={part.label} placement="bottom">
      <TooltipTrigger
        data-part-index={i}
        className={cn(
          "flex cursor-default flex-col whitespace-nowrap rounded px-1 py-px text-left text-xs transition-colors",
          isLegendRow ? "shrink-0" : LEGEND_ITEM_CLASS_NAME,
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
  ));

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
              activeProps={segmentProps(i)}
            />
          ))}
      </div>
      {!hideLegend &&
        (isLegendRow ? (
          <Scrollable ref={legendRef}>
            <div className={LEGEND_ROW_CLASS_NAME}>{legendItems}</div>
          </Scrollable>
        ) : (
          <div className={LEGEND_CLASS_NAME}>{legendItems}</div>
        ))}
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
