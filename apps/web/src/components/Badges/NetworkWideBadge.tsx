import type { FC } from "react";

import { Badge } from "./Badge";

export const NETWORK_WIDE_DESCRIPTION =
  "This value is for all the network. The category and rollup filters do not change it.";

/**
 * Marks a value that is for all the network. The category and rollup filters
 * do not change it.
 */
export const NetworkWideBadge: FC = function () {
  return (
    <Badge
      size="xs"
      variant="primary"
      className="font-medium"
      title={NETWORK_WIDE_DESCRIPTION}
    >
      Network-wide
    </Badge>
  );
};
