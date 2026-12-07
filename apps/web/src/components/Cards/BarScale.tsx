import type { FC, ReactNode } from "react";

import { BAR_FOOTER_CLASS_NAME } from "./bar-segments";

export type BarScaleProps = {
  /** The end of the scale, at the right end of the bar. */
  total: ReactNode;
};

/**
 * The line under a bar of a metric card: 0 at the left end and the total at
 * the right end.
 */
export const BarScale: FC<BarScaleProps> = function ({ total }) {
  return (
    <div className={`${BAR_FOOTER_CLASS_NAME} h-[18px] justify-between`}>
      <span className="px-1">0</span>
      {total}
    </div>
  );
};
