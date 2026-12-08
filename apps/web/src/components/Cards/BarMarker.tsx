import type { FC, ReactNode } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
const ALIGN_PADDING_CLASS_NAMES: Record<BarMarkerAlign, string> = {
  center: "",
  start: "pl-1",
  end: "pr-1",
};

// The CSS placement of a label before its size is known.
const ALIGN_SHIFT_CLASS_NAMES: Record<BarMarkerAlign, string> = {
  center: "-translate-x-1/2",
  start: "",
  end: "-translate-x-full",
};

// The part of the width of a label that is to the left of its line.
const ALIGN_SHIFTS: Record<BarMarkerAlign, number> = {
  center: 0.5,
  start: 0,
  end: 1,
};

// The width of the padding of a "start" or an "end" label (pl-1 or pr-1).
const ALIGN_PADDING_WIDTH = 4;

// The space between two labels that move apart.
const LABEL_GAP = 4;

export type MarkerLabelSize = {
  position: number;
  align: BarMarkerAlign;
  /** The width of the label, in pixels. */
  width: number;
};

/**
 * Returns the left side of each label, in pixels from the left end of the
 * bar. A label is at its line, on its side of the line. A label that does not
 * fit at its line moves to stay on the bar, and labels that cover each other
 * move apart.
 */
export function placeMarkerLabels(
  barWidth: number,
  labels: readonly MarkerLabelSize[]
): number[] {
  const lefts = labels.map(({ position, align, width }) =>
    Math.min(
      Math.max(position * barWidth - ALIGN_SHIFTS[align] * width, 0),
      Math.max(barWidth - width, 0)
    )
  );
  const order = labels
    .map((_, i) => i)
    .sort((a, b) => (lefts[a] ?? 0) - (lefts[b] ?? 0));

  // From left to right, a label starts after the label before it.
  order.forEach((i, n) => {
    const prev = order[n - 1];

    if (prev !== undefined) {
      const minLeft =
        (lefts[prev] ?? 0) + (labels[prev]?.width ?? 0) + LABEL_GAP;

      lefts[i] = Math.max(lefts[i] ?? 0, minLeft);
    }
  });

  // From right to left, a label ends on the bar and before the next label.
  [...order].reverse().forEach((i, n, reversed) => {
    const next = reversed[n - 1];
    const width = labels[i]?.width ?? 0;
    const maxLeft =
      next === undefined
        ? barWidth - width
        : (lefts[next] ?? 0) - LABEL_GAP - width;

    lefts[i] = Math.max(Math.min(lefts[i] ?? 0, maxLeft), 0);
  });

  return lefts;
}

// useLayoutEffect gives a warning on the server. The labels are measured only
// in the browser.
const useBrowserLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Measures the width of an element and of each label of a list. A width is
 * undefined until the element has a size, for example before the first
 * layout.
 */
function useLabelWidths(count: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [widths, setWidths] = useState<{
    container: number;
    labels: number[];
  }>();

  useBrowserLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const measure = () => {
      const containerWidth = container.getBoundingClientRect().width;
      const labelWidths = labelRefs.current
        .slice(0, count)
        .map((label) => label?.getBoundingClientRect().width ?? 0);

      setWidths(
        containerWidth > 0
          ? { container: containerWidth, labels: labelWidths }
          : undefined
      );
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(measure);

    observer.observe(container);
    labelRefs.current.forEach((label) => label && observer.observe(label));

    return () => observer.disconnect();
  }, [count]);

  return { containerRef, labelRefs, widths };
}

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
    const { containerRef, labelRefs, widths } = useLabelWidths(markers.length);
    const lefts = widths
      ? placeMarkerLabels(
          widths.container,
          markers.map((marker, i) => {
            const align = alignments[i] ?? "center";

            return {
              position: marker.position,
              align,
              width:
                (widths.labels[i] ?? 0) +
                (align === "center" ? 0 : ALIGN_PADDING_WIDTH),
            };
          })
        )
      : undefined;

    if (markers.length === 0) {
      return null;
    }

    return (
      <div
        ref={containerRef}
        className="relative h-4"
        aria-hidden={markers.some((m) => m.tooltip) ? undefined : true}
      >
        {markers.map((marker, i) => (
          <BarMarkerLabel
            key={marker.label}
            {...marker}
            align={alignments[i]}
            left={lefts?.[i]}
            contentRef={(el) => {
              labelRefs.current[i] = el;
            }}
          />
        ))}
      </div>
    );
  };

type BarMarkerLabelProps = BarMarkerProps & {
  /**
   * The left side of the label, in pixels from the left end of the bar.
   * Until it is known, CSS puts the label at its line.
   */
  left?: number;
  /** Gets the element of the text, to measure its width. */
  contentRef: (el: HTMLSpanElement | null) => void;
};

/**
 * The label of a marker: its name and its value. It moves from the left end
 * to its place with the same animation as the bar segments. With a tooltip,
 * the label is a button that opens it. The parent must have a relative
 * position.
 */
const BarMarkerLabel: FC<BarMarkerLabelProps> = function ({
  label,
  value,
  position,
  tooltip,
  align = "center",
  left,
  contentRef,
}) {
  const percentage = useAnimatedPercentage(position, 1);
  const className = cn(
    LABEL_CLASS_NAME,
    "absolute bottom-1",
    ALIGN_PADDING_CLASS_NAMES[align],
    left === undefined && ALIGN_SHIFT_CLASS_NAMES[align]
  );
  // The label moves to its place while the animation goes from 0 to the
  // position of its marker.
  const style = {
    left: percentage.value.to((v) =>
      left === undefined
        ? `${v * 100}%`
        : `${position > 0 ? (left * v) / position : left}px`
    ),
  };
  const content = (
    <span ref={contentRef}>
      {label}
      {value && (
        <>
          {" "}
          <span className={VALUE_CLASS_NAME}>{value}</span>
        </>
      )}
    </span>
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
