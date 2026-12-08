import type { FC, ReactNode } from "react";
import cn from "classnames";

import { getContentRevealProps } from "~/components/ContentReveal";
import { DistributionBar } from "~/components/DistributionBar";
import type { DistributionSegment } from "~/components/DistributionBar";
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
  getBarFraction,
  getDisplayedFee,
  getMetricValue,
  NO_VALUE,
  RANKING_METRIC_LABELS,
} from "./helpers";
import type { RankingItem, RankingMetrics } from "./helpers";

export type RankedRowProps = {
  item: RankingItem;
  /** The metric that orders the ranking of the row. */
  metric: RankingMetric;
  /**
   * The value of the first row of the card. The bar of that row is full, and
   * the bars of the other rows are in proportion to it.
   */
  maxValue: number | null;
  /** True when the network has an ETH price. Then a fee shows its USD value. */
  hasEthPrice?: boolean;
  /**
   * The position of the row in its list. The rows show one after the other,
   * as the rows of a table. A row with no index shows with no animation.
   */
  revealIndex?: number;
};

// From the `sm` width, the value column has a fixed width. Then the
// sparklines of all the rows are in one column, below their header.
export const RANKED_ROW_VALUE_COLUMN_CLASS_NAME = "sm:w-28";

const SECONDARY_CLASS_NAME =
  "text-xs text-contentTertiary-light dark:text-contentTertiary-dark";

// The part of the bar after the value. It has no color, so the track of the
// bar shows.
const REST_SEGMENT_COLOR = "bg-transparent";

// The colors of the fee parts are the colors of the fee distribution of a
// transaction (see TransactionFeeDistribution).
function getFeeParts(metrics: RankingMetrics) {
  return [
    {
      id: "blob-fee",
      name: "Blob fee",
      value: metrics.totalBlobBaseFee,
      color: "bg-orange-500 dark:bg-orange-400",
    },
    {
      id: "execution-base-fee",
      name: "Execution base fee",
      value: metrics.totalExecutionBaseFee ?? 0n,
      color: "bg-primary-700 dark:bg-primary-500",
    },
    {
      id: "priority-fee",
      name: "Priority fee",
      value: metrics.totalPriorityFee ?? 0n,
      color: "bg-primary-350 dark:bg-primary-300",
    },
  ].filter(({ value }) => value > 0n);
}

/**
 * Returns the segments of the bar of a row, as parts of 1. The segments
 * fill `fraction` of the bar, and a segment with no color fills the rest.
 */
function getBarSegments(
  metrics: RankingMetrics,
  metric: RankingMetric,
  fraction: number,
  valueLabel: string
): DistributionSegment[] {
  let segments: DistributionSegment[];

  if (metric !== "fees") {
    segments = [
      {
        id: "value",
        label: valueLabel,
        value: fraction,
        color: "bg-primary-700 dark:bg-primary-500",
      },
    ];
  } else if (metrics.totalFee === null || metrics.totalFee <= 0n) {
    // A row with no total fee has an empty bar: its blob fee is not a value
    // of this ranking.
    segments = [];
  } else {
    const totalFee = Number(metrics.totalFee);

    segments = getFeeParts(metrics).map(({ id, name, value, color }) => ({
      id,
      label: `${name}: ${formatFee(value)}`,
      value: (Number(value) / totalFee) * fraction,
      color,
    }));
  }

  const used = segments.reduce((sum, { value }) => sum + Number(value), 0);

  return [
    ...segments,
    {
      id: "rest",
      label: "Difference from the first row",
      value: Math.max(0, 1 - used),
      color: REST_SEGMENT_COLOR,
    },
  ];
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
 * One row of a ranking: the rank, the ranked entity, the value with a bar,
 * the share of the network total, the rank movement and a sparkline of the
 * value in each period of the rolling window.
 */
export const RankedRow: FC<RankedRowProps> = function ({
  item,
  metric,
  maxValue,
  hasEthPrice = false,
  revealIndex,
}) {
  const { metrics } = item;
  const { primary, secondary } = formatValue(metrics, metric, hasEthPrice);
  const fraction = getBarFraction(getMetricValue(metrics, metric), maxValue);
  const metricLabel = RANKING_METRIC_LABELS[metric];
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
            RANKED_ROW_VALUE_COLUMN_CLASS_NAME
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
        </div>
        <span
          data-testid="ranked-row-share"
          title={metric === "blobs" ? "Blob space share" : "Share of the total"}
          className="hidden w-12 shrink-0 text-right tabular-nums text-contentSecondary-light dark:text-contentSecondary-dark sm:block"
        >
          {formatSharePercentage(item.share)}
        </span>
        <span className="flex w-12 shrink-0 justify-end text-xs">
          <RankMovement
            rank={item.rank}
            previousRank={item.previousRank}
            isNew={item.isNew}
          />
        </span>
      </div>
      <div className="flex items-center gap-2 pl-8 sm:pl-9">
        <div className="min-w-0 flex-1">
          <DistributionBar
            label={metric === "fees" ? "Fee parts" : metricLabel}
            segments={getBarSegments(
              metrics,
              metric,
              fraction,
              `${metricLabel}: ${primary}`
            )}
          />
        </div>
        {/* On a narrow screen, the share shows here, so that the name of
            the entity has more space. */}
        <span
          data-testid="ranked-row-share-narrow"
          className="w-10 shrink-0 text-right text-xs tabular-nums text-contentSecondary-light dark:text-contentSecondary-dark sm:hidden"
        >
          {formatSharePercentage(item.share)}
        </span>
      </div>
    </li>
  );
};
