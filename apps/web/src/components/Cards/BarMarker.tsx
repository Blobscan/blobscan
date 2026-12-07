import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";

import { Tooltip, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";

export type BarMarkerProps = {
  /** The name of the marker, for example "Target" or "Min". */
  label: string;
  /** The value after the name, in bold, for example "31%". */
  value?: string;
  /** The place of the marker on the bar, from 0 (left) to 1 (right). */
  position: number;
  /** The content of a tooltip that opens on the label, if given. */
  tooltip?: ReactNode;
  /**
   * The side of the label from its line. "center" (the default) puts the
   * middle of the label on the line. "end" puts the label to the left of the
   * line, and "start" to the right.
   */
  align?: BarMarkerAlign;
};

export type BarMarkerAlign = "center" | "start" | "end";

// With "start" or "end", a small space separates the label from its line.
const ALIGN_CLASS_NAMES: Record<BarMarkerAlign, string> = {
  center: "-translate-x-1/2",
  start: "pl-1",
  end: "-translate-x-full pr-1",
};

// When two labels are nearer than this part of the bar, they move to the two
// sides of their lines, so that they do not cover each other.
const MIN_CENTERED_DISTANCE = 0.35;

/**
 * Returns the side of the label of each marker. Two near markers have their
 * labels on their outer sides: the left marker to the left, and the right
 * marker to the right. A marker with its own side keeps it.
 */
export function getMarkerAlignments(
  markers: readonly Pick<BarMarkerProps, "position" | "align">[]
): BarMarkerAlign[] {
  const [first, second] = markers;
  const areNear =
    markers.length === 2 &&
    first !== undefined &&
    second !== undefined &&
    Math.abs(first.position - second.position) < MIN_CENTERED_DISTANCE;

  return markers.map((marker, i) => {
    if (marker.align) {
      return marker.align;
    }

    if (!areNear || !first || !second) {
      return "center";
    }

    const other = i === 0 ? second : first;

    return marker.position <= other.position ? "end" : "start";
  });
}

const LABEL_CLASS_NAME =
  "cursor-default whitespace-nowrap text-[11px] leading-none text-contentSecondary-light dark:text-contentSecondary-dark";

const VALUE_CLASS_NAME =
  "font-medium text-content-light dark:text-content-dark";

// A marker line uses the accent color of the charts (LINE_ACCENT_COLOR), so
// that it has the color of the reference lines of the charts.
const LINE_CLASS_NAME = "bg-amber-600 dark:bg-amber-400";

/**
 * The labels of the markers of a bar, in one line above it. Two near labels
 * go to the outer sides of their lines. A bar with no markers has no line, so
 * that its card is not higher than necessary. The bar is at the bottom of its
 * card, thus the bars of a row stay at the same height.
 */
export const BarMarkerLabels: FC<{ markers: readonly BarMarkerProps[] }> =
  function ({ markers }) {
    const alignments = getMarkerAlignments(markers);

    if (markers.length === 0) {
      return null;
    }

    return (
      <div
        className="relative h-4"
        aria-hidden={markers.some((m) => m.tooltip) ? undefined : true}
      >
        {markers.map((marker, i) => (
          <BarMarkerLabel
            key={marker.label}
            {...marker}
            align={alignments[i]}
          />
        ))}
      </div>
    );
  };

/**
 * The label of a marker: its name and its value. It moves from the left end
 * to its place with the same animation as the bar segments. With a tooltip,
 * the label is a button that opens it. The parent must have a relative
 * position.
 */
const BarMarkerLabel: FC<BarMarkerProps> = function ({
  label,
  value,
  position,
  tooltip,
  align = "center",
}) {
  const percentage = useAnimatedPercentage(position, 1);
  const className = cn(
    LABEL_CLASS_NAME,
    "absolute bottom-1",
    ALIGN_CLASS_NAMES[align]
  );
  const style = { left: percentage.value.to((v) => `${v * 100}%`) };
  const content = (
    <>
      {label}
      {value && (
        <>
          {" "}
          <span className={VALUE_CLASS_NAME}>{value}</span>
        </>
      )}
    </>
  );

  if (!tooltip) {
    return (
      <animated.span className={className} style={style}>
        {content}
      </animated.span>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <animated.button type="button" className={className} style={style}>
          {content}
        </animated.button>
      </TooltipTrigger>
      {tooltip}
    </Tooltip>
  );
};

/**
 * The line of a marker, across a bar. The parent of the line must have a
 * relative position.
 */
export const BarMarkerLine: FC<Pick<BarMarkerProps, "position">> = function ({
  position,
}) {
  const percentage = useAnimatedPercentage(position, 1);

  return (
    <animated.div
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 ${LINE_CLASS_NAME}`}
      style={{ left: percentage.value.to((value) => `${value * 100}%`) }}
    />
  );
};
