import type { FC, ReactNode } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { animated } from "@react-spring/web";
import cn from "classnames";

import { useAnimatedPercentage } from "~/hooks/useAnimatedPercentage";
import { BAR_FOOTER_CLASS_NAME } from "./bar-segments";

export type BarScaleProps = {
  /** The end of the scale, at the right end of the bar. */
  total: ReactNode;
  /**
   * A value on the scale, under its place on the bar, for example the end of
   * the used part of a progress bar.
   */
  value?: { position: number; content: ReactNode };
};

// The smallest space between the value and an end of the scale, in pixels.
const MIN_GAP = 8;

type HiddenEnds = { start: boolean; end: boolean };

const NO_HIDDEN_ENDS: HiddenEnds = { start: false, end: false };

/**
 * The line under a bar of a metric card: 0 at the left end, the total at the
 * right end and, when given, a value under its place. The value stays in the
 * line: it is at the left of its place at the start of the bar, and at the
 * right of it at the end. When the value covers an end of the scale, that
 * end is hidden.
 */
export const BarScale: FC<BarScaleProps> = function ({ total, value }) {
  const lineRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const valueRef = useRef<HTMLDivElement>(null);
  const [hiddenEnds, setHiddenEnds] = useState(NO_HIDDEN_ENDS);
  const position = value?.position;
  const animatedPosition = useAnimatedPercentage(position ?? 0, 1);

  // The ends that the value covers come from its final place, so that they
  // do not change while the value moves.
  useLayoutEffect(() => {
    const line = lineRef.current;

    if (!line || position === undefined) {
      setHiddenEnds(NO_HIDDEN_ENDS);

      return;
    }

    const update = () => {
      const lineWidth = line.clientWidth;
      const valueWidth = valueRef.current?.offsetWidth ?? 0;

      // Without a layout (for example in tests), all the text shows.
      if (!lineWidth || !valueWidth) {
        setHiddenEnds(NO_HIDDEN_ENDS);

        return;
      }

      const valueStart = position * (lineWidth - valueWidth);
      const valueEnd = valueStart + valueWidth;
      const startWidth = startRef.current?.offsetWidth ?? 0;
      const endWidth = endRef.current?.offsetWidth ?? 0;

      setHiddenEnds({
        start: valueStart < startWidth + MIN_GAP,
        end: valueEnd > lineWidth - endWidth - MIN_GAP,
      });
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(update);

    observer.observe(line);

    return () => observer.disconnect();
  }, [position]);

  return (
    <div
      ref={lineRef}
      className={cn(BAR_FOOTER_CLASS_NAME, "relative h-[18px] justify-between")}
    >
      <span
        ref={startRef}
        className={cn("px-1", { invisible: hiddenEnds.start })}
      >
        0
      </span>
      <span ref={endRef} className={cn({ invisible: hiddenEnds.end })}>
        {total}
      </span>
      {value && (
        <animated.div
          ref={valueRef}
          data-testid="bar-scale-value"
          className="absolute top-0 flex h-full items-center"
          // The value moves back by the same part of its width as its place
          // on the bar. Thus it never goes out of the line.
          style={{
            left: animatedPosition.value.to((v) => `${v * 100}%`),
            transform: animatedPosition.value.to(
              (v) => `translateX(-${v * 100}%)`
            ),
          }}
        >
          {value.content}
        </animated.div>
      )}
    </div>
  );
};
