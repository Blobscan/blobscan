import type { FC } from "react";
import cn from "classnames";

export type SparklineProps = {
  /** The value of each period. A null value is a period with no data. */
  values: (number | null)[];
  /** The text alternative of the line. */
  label: string;
  width?: number;
  height?: number;
  className?: string;
};

// The space between the line and the edge of the image, so that the stroke
// is not cut.
const PADDING = 2;

type Point = { x: number; y: number };

/**
 * Returns the groups of points of the line. A null value ends a group, so
 * the line has a gap at each period with no data.
 */
function buildSegments(
  values: (number | null)[],
  width: number,
  height: number
): Point[][] {
  const known = values.filter((value): value is number => value !== null);
  const min = Math.min(...known);
  const max = Math.max(...known);
  const range = max - min;
  const innerWidth = width - PADDING * 2;
  const innerHeight = height - PADDING * 2;
  const step = values.length > 1 ? innerWidth / (values.length - 1) : 0;
  const segments: Point[][] = [];
  let segment: Point[] = [];

  values.forEach((value, i) => {
    if (value === null) {
      if (segment.length) {
        segments.push(segment);
      }

      segment = [];

      return;
    }

    segment.push({
      x: PADDING + i * step,
      // Equal values give a flat line at the middle of the image.
      y:
        range === 0
          ? height / 2
          : PADDING + innerHeight * (1 - (value - min) / range),
    });
  });

  if (segment.length) {
    segments.push(segment);
  }

  return segments;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

/**
 * A small line that shows the shape of a series of values. It has no axes
 * and no labels.
 */
export const Sparkline: FC<SparklineProps> = function ({
  values,
  label,
  width = 72,
  height = 20,
  className,
}) {
  const segments = buildSegments(values, width, height);

  return (
    <svg
      role="img"
      aria-label={label}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn(
        "shrink-0 text-accent-light dark:text-accent-dark",
        className
      )}
    >
      {segments.map((points, i) =>
        points.length === 1 && points[0] ? (
          // One period between two gaps has no line. A dot shows it.
          <circle
            key={i}
            cx={round(points[0].x)}
            cy={round(points[0].y)}
            r={1}
            fill="currentColor"
          />
        ) : (
          <polyline
            key={i}
            points={points
              .map(({ x, y }) => `${round(x)},${round(y)}`)
              .join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )
      )}
    </svg>
  );
};
