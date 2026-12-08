import type { FC, ReactNode } from "react";

import { DistributionBar } from "~/components/DistributionBar";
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
};

const TRACK_CLASS_NAME =
  "h-1 w-full overflow-hidden rounded-md bg-primary-200 dark:bg-primary-800";

const SECONDARY_CLASS_NAME =
  "text-xs text-contentTertiary-light dark:text-contentTertiary-dark";

// The colors of the fee parts are the colors of the fee distribution of a
// transaction (see TransactionFeeDistribution).
function getFeeSegments(metrics: RankingMetrics) {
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
  ]
    .filter(({ value }) => value > 0n)
    .map(({ id, name, value, color }) => ({
      id,
      label: `${name}: ${formatFee(value)}`,
      value,
      color,
    }));
}

function Bar({
  metrics,
  metric,
  fraction,
}: {
  metrics: RankingMetrics;
  metric: RankingMetric;
  fraction: number;
}) {
  const width = `${Math.round(fraction * 10000) / 100}%`;

  if (metric === "fees") {
    const segments = metrics.totalFee === null ? [] : getFeeSegments(metrics);

    // A row with no total fee has an empty bar: its blob fee is not a value
    // of this ranking.
    return (
      <div className={TRACK_CLASS_NAME} data-testid="ranked-row-bar">
        {segments.length > 0 && (
          <div className="h-full" style={{ width }} data-bar-fill>
            <DistributionBar label="Fee parts" segments={segments} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={TRACK_CLASS_NAME} data-testid="ranked-row-bar" aria-hidden>
      <div
        data-bar-fill
        className="h-full rounded-md bg-primary-700 transition-[width] duration-300 dark:bg-primary-500"
        style={{ width }}
      />
    </div>
  );
}

function getValue(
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
}) {
  const { metrics } = item;
  const { primary, secondary } = getValue(metrics, metric, hasEthPrice);
  const fraction = getBarFraction(getMetricValue(metrics, metric), maxValue);
  const metricLabel = RANKING_METRIC_LABELS[metric];

  return (
    <li className="flex flex-col gap-1.5 py-2.5 text-sm">
      <div className="flex items-center gap-3">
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
        <div className="flex shrink-0 flex-col items-end text-right tabular-nums">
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
          className="w-12 shrink-0 text-right tabular-nums text-contentSecondary-light dark:text-contentSecondary-dark"
        >
          {formatSharePercentage(item.share)}
        </span>
        <span className="flex w-10 shrink-0 justify-end text-xs">
          <RankMovement
            rank={item.rank}
            previousRank={item.previousRank}
            isNew={item.isNew}
          />
        </span>
      </div>
      <div className="pl-9">
        <Bar metrics={metrics} metric={metric} fraction={fraction} />
      </div>
    </li>
  );
};
