import type { FC, ReactNode } from "react";
import cn from "classnames";

import { BAR_FOOTER_CLASS_NAME } from "./bar-segments";

export type BarScaleProps = {
  /**
   * The start of the scale, at the left end of the bar. A progress bar has
   * no start, because it always starts at 0.
   */
  start?: ReactNode;
  /** The end of the scale, at the right end of the bar. */
  total: ReactNode;
};

/**
 * The line under a bar of a metric card: the start (if there is one) at the
 * left end and the total at the right end. The texts are flush with the ends
 * of the bar, and they have no unit of a count. The tooltips of a bar show
 * the full amounts with their units.
 */
export const BarScale: FC<BarScaleProps> = function ({ start, total }) {
  return (
    <div
      className={cn(
        BAR_FOOTER_CLASS_NAME,
        "h-4",
        start === undefined ? "justify-end" : "justify-between"
      )}
    >
      {start}
      {total}
    </div>
  );
};
