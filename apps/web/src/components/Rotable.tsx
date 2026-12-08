import type { FC, ReactNode } from "react";
import { animated, useSpring } from "@react-spring/web";

export type RotableProps = {
  children: ReactNode;
  rotated: boolean;
  angle: number;
};

/**
 * Rotates its children. This component is not interactive: put it in or
 * around a button, and give the click handler to that button. It must not
 * render a button, because a button in a button is not valid HTML.
 */
export const Rotable: FC<RotableProps> = function ({
  children,
  angle,
  rotated,
}) {
  const props = useSpring({
    from: { rotate: 0 },
    to: { rotate: Number(rotated) * angle },
  });

  return (
    <div className="inline-block">
      <animated.div style={props}>{children}</animated.div>
    </div>
  );
};
