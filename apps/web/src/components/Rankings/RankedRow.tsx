import type { FC, ReactNode } from "react";
import cn from "classnames";
import { formatEther } from "viem";

import { MetricDistribution } from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import { getContentRevealProps } from "~/components/ContentReveal";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "~/components/TimeseriesCharts/colors";
import type { RankingMetric } from "~/schemas/rankings";
import { formatEthFiatPrice } from "~/utils";
import { RankMovement } from "./RankMovement";
import { RankedEntity } from "./RankedEntity";
import { Sparkline } from "./Sparkline";
import {
  formatEfficiency,
  formatFee,
  formatMetricValue,
  formatSharePercentage,
  getDisplayedFee,
  NO_VALUE,
  RANKING_METRIC_LABELS,
} from "./helpers";
import type { RankingItem, RankingMetrics } from "./helpers";

export type RankedRowProps = {
  item: RankingItem;
  /** The metric that orders the ranking of the row. */
  metric: RankingMetric;
  /** True when the network has an ETH price. Then a fee shows its USD value. */
  hasEthPrice?: boolean;
  /**
   * True when the network total of the metric is not available. The share
   * is then a part of the total of the entities that have a value.
   */
  isSharePartial?: boolean;
  /**
   * The position of the row in its list. The rows show one after the other,
   * as the rows of a table. A row with no index shows with no animation.
   */
  revealIndex?: number;
};

/**
 * Returns the class of the width of the value column. From the `sm` width,
 * the column has a fixed width. Then the sparklines of all the rows are in
 * one column, below their header. The fee column is wider, because a fee is
 * a long text and has the bar of the fee parts below it.
 */
export function getValueColumnClassName(metric: RankingMetric) {
  return metric === "fees" ? "sm:w-36" : "sm:w-28";
}

// The share column has a fixed width, so the share bars of all the rows have
// the same length and are in one column, below their header.
export const RANKED_ROW_SHARE_COLUMN_CLASS_NAME = "w-14 sm:w-20";

const SHARE_BAR_COLOR = EXECUTION_BASE_FEE_COLOR;

const SECONDARY_CLASS_NAME =
  "text-xs text-contentTertiary-light dark:text-contentTertiary-dark";

type FeePartKey =
  | "totalExecutionBaseFee"
  | "totalPriorityFee"
  | "totalBlobBaseFee";

// The names, the order and the colors of the fee parts are the same as in
// the fee card of the Stats page.
const FEE_PARTS = [
  {
    key: "totalExecutionBaseFee",
    label: "Execution base",
    color: EXECUTION_BASE_FEE_COLOR,
  },
  { key: "totalPriorityFee", label: "Priority", color: PRIORITY_FEE_COLOR },
  { key: "totalBlobBaseFee", label: "Blob", color: BLOB_FEE_COLOR },
] as const satisfies readonly {
  key: FeePartKey;
  label: string;
  color: { light: string; dark: string };
}[];

/**
 * Returns the parts of the total fee, for the bar of the fee parts. Returns
 * no parts when the total fee is not available: the blob fee alone is not a
 * value of the fee ranking. The bar is then empty.
 */
function getFeeParts(metrics: RankingMetrics): MetricDistributionPart[] {
  if (metrics.totalFee === null || metrics.totalFee <= 0n) {
    return [];
  }

  return FEE_PARTS.map(({ key, label, color }) => {
    const wei = metrics[key] ?? 0n;

    return {
      label,
      value: Number(formatEther(wei)),
      color,
      // The bar has no legend. With a legend value, the tooltip shows the
      // amount and its share of the total fee.
      legendValue: formatFee(wei),
      tooltipValue: formatFee(wei),
    };
  });
}

function formatValue(
  metrics: RankingMetrics,
  metric: RankingMetric,
  hasEthPrice: boolean
): { primary: string; secondary?: ReactNode } {
  if (metric === "fees") {
    const { wei, usd, isTotalFeeAvailable } = getDisplayedFee(metrics);
    const usdText =
      hasEthPrice && usd !== null ? formatEthFiatPrice(usd) : undefined;

    return {
      primary: formatFee(wei),
      secondary: isTotalFeeAvailable ? (
        usdText
      ) : (
        <>{usdText ? `${usdText} · ` : ""}Total fee not available</>
      ),
    };
  }

  if (metric === "usageSize") {
    return {
      primary: formatMetricValue(metrics, metric),
      secondary: `Efficiency ${formatEfficiency(metrics)}`,
    };
  }

  return { primary: formatMetricValue(metrics, metric) };
}

/**
 * One row of a ranking: the rank, the ranked entity, a sparkline of the
 * value in each period of the rolling window, the value, the share of the
 * network total and the rank movement. Each bar is below the value that it
 * refers to: the bar of the share is below the share, and the bar of the fee
 * parts is below the total fee.
 */
export const RankedRow: FC<RankedRowProps> = function ({
  item,
  metric,
  hasEthPrice = false,
  isSharePartial = false,
  revealIndex,
}) {
  const { metrics } = item;
  const { primary, secondary } = formatValue(metrics, metric, hasEthPrice);
  const metricLabel = RANKING_METRIC_LABELS[metric];
  const shareLabel = metric === "blobs" ? "Blob space share" : "Share";
  const shareTotalText = isSharePartial
    ? "of the total of the entities that have a value"
    : "of the network total";
  const sharePercentage = formatSharePercentage(item.share);
  const reveal =
    revealIndex === undefined ? undefined : getContentRevealProps(revealIndex);

  return (
    <li
      className={cn("flex flex-col gap-1.5 py-2.5 text-sm", reveal?.className)}
      style={reveal?.style}
    >
      <div className="flex items-center gap-2 sm:gap-3">
        <span
          data-testid="ranked-row-rank"
          title={item.rank === null ? "No rank" : `Rank ${item.rank}`}
          className="w-6 shrink-0 text-right tabular-nums text-contentTertiary-light dark:text-contentTertiary-dark"
        >
          {item.rank ?? NO_VALUE}
        </span>
        <div className="min-w-0 flex-1">
          <RankedEntity rollup={item.rollup} address={item.address} />
        </div>
        <Sparkline
          values={item.series}
          label={`${metricLabel} in each period of the window`}
          className="hidden sm:block"
        />
        <div
          className={cn(
            "flex shrink-0 flex-col items-end text-right tabular-nums",
            getValueColumnClassName(metric)
          )}
        >
          <span
            data-testid="ranked-row-value"
            className="font-medium text-content-light dark:text-content-dark"
          >
            {primary}
          </span>
          {secondary && (
            <span
              data-testid="ranked-row-secondary"
              className={SECONDARY_CLASS_NAME}
            >
              {secondary}
            </span>
          )}
          {metric === "fees" && (
            // A full bar is the total fee of the entity. The tooltip of a
            // segment gives the amount of the fee part and its percentage.
            <div className="mt-1 w-full">
              <MetricDistribution
                ariaLabel="Fee parts"
                unit="Ether"
                parts={getFeeParts(metrics)}
                hideLegend
              />
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex shrink-0 flex-col items-end",
            RANKED_ROW_SHARE_COLUMN_CLASS_NAME
          )}
        >
          <span
            data-testid="ranked-row-share"
            className="tabular-nums text-contentSecondary-light dark:text-contentSecondary-dark"
          >
            {sharePercentage}
          </span>
          {/* A full bar is the total of the share. The bar is the same
              component as the bar of the fee parts, so that all the bars of
              a ranking look the same. */}
          <div className="mt-1 w-full">
            <MetricDistribution
              ariaLabel={shareLabel}
              unit=""
              total={1}
              parts={
                item.share === null
                  ? []
                  : [
                      {
                        label: shareLabel,
                        value: item.share,
                        color: SHARE_BAR_COLOR,
                        tooltipValue: `${sharePercentage} ${shareTotalText}`,
                      },
                    ]
              }
              hideLegend
            />
          </div>
        </div>
        <span className="flex w-12 shrink-0 justify-end text-xs">
          <RankMovement
            rank={item.rank}
            previousRank={item.previousRank}
            isNew={item.isNew}
          />
        </span>
      </div>
    </li>
  );
};
