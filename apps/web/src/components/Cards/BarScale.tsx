import type { FC, ReactNode } from "react";

import { BAR_FOOTER_CLASS_NAME } from "./bar-segments";

export type BarScaleProps = {
  /** The start of the scale, at the left end of the bar. It is 0 if not given. */
  start?: ReactNode;
  /** The end of the scale, at the right end of the bar. */
  total: ReactNode;
};

/**
 * The line under a bar of a metric card: the start (0 by default) at the left
 * end and the total at the right end. The texts are flush with the ends of the bar, and they have
 * no unit of a count. The tooltips of a bar show the full amounts with their
 * units.
 */
export const BarScale: FC<BarScaleProps> = function ({
  start = <span>0</span>,
  total,
}) {
  return (
    <div className={`${BAR_FOOTER_CLASS_NAME} h-[18px] justify-between`}>
      {start}
      {total}
    </div>
  );
};
