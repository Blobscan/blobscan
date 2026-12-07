import type { FC, ReactNode } from "react";
import { animated } from "@react-spring/web";

import { Tooltip, TooltipTrigger } from "~/components/Tooltip";
import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";

export type BarMarkerProps = {
  /** The text of the marker, for example "Target" or "Avg. 31%". */
  label: string;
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

// The arrow under a label is 8px wide. With "start" or "end", the label moves
// 4px back, so that the middle of the arrow is on the line.
const ALIGN_CLASS_NAMES: Record<BarMarkerAlign, string> = {
  center: "-translate-x-1/2 items-center",
  start: "-translate-x-1 items-start",
  end: "-translate-x-[calc(100%-4px)] items-end",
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

// The marker classes use the accent color of the charts (LINE_ACCENT_COLOR),
// so that a marker has the color of the reference lines of the charts.

const LABEL_CLASS_NAME =
  "whitespace-nowrap rounded bg-amber-100 px-1 text-[11px] font-medium text-amber-800 dark:bg-amber-400/20 dark:text-amber-300";

const ACCENT_BORDER_CLASS_NAME = "border-t-amber-600 dark:border-t-amber-400";

const ACCENT_BACKGROUND_CLASS_NAME = "bg-amber-600 dark:bg-amber-400";

/**
 * The labels of the markers of a bar, in one line above it. Two near labels
 * go to the outer sides of their lines.
 */
export const BarMarkerLabels: FC<{ markers: readonly BarMarkerProps[] }> =
  function ({ markers }) {
    const alignments = getMarkerAlignments(markers);

    return (
      <div
        className="relative h-5"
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
 * The label of a marker. It moves from the left end to its place with the
 * same animation as the bar segments. With a tooltip, the label is a button
 * that opens it. The parent must have a relative position.
 */
const BarMarkerLabel: FC<BarMarkerProps> = function ({
  label,
  position,
  tooltip,
  align = "center",
}) {
  const percentage = useAnimatedPercentage(position, 1);

  return (
    <>
      <animated.div
        className={`absolute bottom-0 flex flex-col ${ALIGN_CLASS_NAMES[align]}`}
        style={{ left: percentage.value.to((value) => `${value * 100}%`) }}
      >
        {tooltip ? (
          <Tooltip>
            <TooltipTrigger className={`${LABEL_CLASS_NAME} cursor-default`}>
              {label}
            </TooltipTrigger>
            {tooltip}
          </Tooltip>
        ) : (
          <span className={LABEL_CLASS_NAME}>{label}</span>
        )}
        <span
          className={`h-0 w-0 border-x-4 border-t-4 border-x-transparent ${ACCENT_BORDER_CLASS_NAME}`}
        />
      </animated.div>
    </>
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
      className={`pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 ${ACCENT_BACKGROUND_CLASS_NAME}`}
      style={{ left: percentage.value.to((value) => `${value * 100}%`) }}
    />
  );
};
