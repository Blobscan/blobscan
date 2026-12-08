import { useState } from "react";

// The shared parts of the bars of the metric cards (MetricProgressBar,
// MetricRangeBar and MetricDistribution).

/**
 * Keeps a fraction of a bar between 0 and 1, so that a segment, a dot or a
 * marker stays in the bar. A value that is not a number gives 0.
 */
export function clampFraction(fraction: number) {
  return Number.isNaN(fraction) ? 0 : Math.min(Math.max(fraction, 0), 1);
}

/** The classes of the empty part of a bar: the track. */
export const BAR_TRACK_CLASS_NAME = "bg-primary-200 dark:bg-primary-800";

/** The classes of the filled part of a bar: the used part, or a range. */
export const BAR_FILL_CLASS_NAME = "bg-primary-700 dark:bg-primary-500";

/** The classes of the line of text under a bar. */
export const BAR_FOOTER_CLASS_NAME =
  "mt-1 flex items-center whitespace-nowrap text-xs text-contentSecondary-light dark:text-contentSecondary-dark";

/**
 * The classes of the button around a segment. The button is taller than the
 * segment, so that the pointer can find a thin segment easily. The negative
 * margin keeps the height of the bar.
 */
export const SEGMENT_BUTTON_CLASS_NAME = "-my-2 h-6 cursor-default py-2";

/** The classes of a segment. A segment grows smoothly when it is active. */
export const SEGMENT_CLASS_NAME =
  "block h-full transition-transform duration-300 ease-out";

/** The class that makes the active segment grow. */
export const ACTIVE_SEGMENT_CLASS_NAME = "scale-y-[1.75]";

/** The class that marks the legend item or the amount of the active part. */
export const ACTIVE_ITEM_CLASS_NAME = "bg-neutral-100 dark:bg-neutral-800";

/** The event handlers of an element that makes a part active. */
export type ActiveProps = {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
};

/**
 * Keeps the part that the pointer or the focus is on. `activeProps(part)`
 * gives the event handlers of an element that makes the part active.
 */
export function useActivePart<T>() {
  const [activePart, setActivePart] = useState<T | null>(null);

  const activeProps = (part: T): ActiveProps => ({
    onMouseEnter: () => setActivePart(part),
    onMouseLeave: () => setActivePart(null),
    onFocus: () => setActivePart(part),
    onBlur: () => setActivePart(null),
  });

  return { activePart, activeProps };
}
