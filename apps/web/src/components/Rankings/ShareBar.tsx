import type { FC } from "react";

import { MetricDistribution } from "~/components/Cards/MetricDistribution";
import { EXECUTION_BASE_FEE_COLOR } from "~/components/TimeseriesCharts/colors";
import { formatSharePercentage } from "./helpers";

const SHARE_BAR_COLOR = EXECUTION_BASE_FEE_COLOR;

export type ShareBarProps = {
  /** The share, from 0 to 1. Null gives an empty bar. */
  share: number | null;
  /** The name of the share. */
  label: string;
  /**
   * True when the network total of the metric is not available. The share
   * is then a part of the total of the entities that have a value.
   */
  isPartial?: boolean;
};

/**
 * The bar of the share of a ranked entity. A full bar is the total of the
 * share. The bar is the same component as the bar of the fee parts, so that
 * all the bars of a ranking look the same. The tooltip tells which total the
 * share uses.
 */
export const ShareBar: FC<ShareBarProps> = function ({
  share,
  label,
  isPartial = false,
}) {
  const totalText = isPartial
    ? "of the total of the entities that have a value"
    : "of the network total";

  return (
    <MetricDistribution
      ariaLabel={label}
      unit=""
      total={1}
      parts={
        share === null
          ? []
          : [
              {
                label,
                value: share,
                color: SHARE_BAR_COLOR,
                tooltipValue: `${formatSharePercentage(share)} ${totalText}`,
              },
            ]
      }
      hideLegend
    />
  );
};
