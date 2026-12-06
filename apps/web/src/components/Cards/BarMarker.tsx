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
};

// The marker classes use the accent color of the charts (LINE_ACCENT_COLOR),
// so that a marker has the color of the reference lines of the charts.

const LABEL_CLASS_NAME =
  "whitespace-nowrap rounded bg-amber-100 px-1 text-[11px] font-medium text-amber-800 dark:bg-amber-400/20 dark:text-amber-300";

const ACCENT_BORDER_CLASS_NAME = "border-t-amber-600 dark:border-t-amber-400";

const ACCENT_BACKGROUND_CLASS_NAME = "bg-amber-600 dark:bg-amber-400";

/**
 * The label of a marker, above a bar. It moves from the left end to its place
 * with the same animation as the bar segments. With a tooltip, the label is
 * a button that opens it.
 */
export const BarMarkerLabel: FC<BarMarkerProps> = function ({
  label,
  position,
  tooltip,
}) {
  const percentage = useAnimatedPercentage(position, 1);

  return (
    <div className="relative h-5" aria-hidden={tooltip ? undefined : true}>
      <animated.div
        className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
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
    </div>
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
