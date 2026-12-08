import type { ReactNode } from "react";
import cn from "classnames";
import { formatEther } from "viem";

import { MetricDistribution } from "~/components/Cards/MetricDistribution";
import type { MetricDistributionPart } from "~/components/Cards/MetricDistribution";
import type {
  TableHeader as TableHeaderRow,
  TableRow,
} from "~/components/Table";
import {
  BLOB_FEE_COLOR,
  EXECUTION_BASE_FEE_COLOR,
  PRIORITY_FEE_COLOR,
} from "~/components/TimeseriesCharts/colors";
import type { RankedEntityType, RankingMetric } from "~/schemas/rankings";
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
  RANKED_ENTITY_COLUMN_LABELS,
  RANKING_METRIC_LABELS,
  RANKING_VALUE_COLUMN_LABELS,
} from "./helpers";
import type { RankingItem, RankingMetrics } from "./helpers";

export type RankedRowOptions = {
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
};

// The widths of the columns. The table has fixed columns, so each column
// has the same width in all the ranking cards and the bars of the cards are
// in line. The entity column has no width: it gets the space that remains.
// The value column has the width that a fee needs: a fee is the longest
// value, and it has the bar of the fee parts below it.
const RANK_COLUMN_CLASS_NAME = "w-8";
// The trend column has more padding on its right side, so that the sparkline
// is clearly apart from the value. The column does not show on a narrow
// screen. It also does not show between `lg` and `xl`: there the page has
// two columns of cards, and a card is too narrow for the trend.
export const TREND_COLUMN_CLASS_NAME =
  "hidden w-36 pr-6 sm:table-cell lg:hidden xl:table-cell";
const SPARKLINE_WIDTH = 112;

/** The position of the trend column in a row. */
export const TREND_COLUMN_INDEX = 2;
const VALUE_COLUMN_CLASS_NAME = "w-32";
const SHARE_COLUMN_CLASS_NAME = "w-20";
const MOVEMENT_COLUMN_CLASS_NAME = "w-[4.5rem]";

// The content of a cell that can have a bar. All the cells have the height
// of two lines of text and a bar, so all the rows have the same height.
// In the fee ranking, the text is at the top and the bar is at the bottom
// (`justify-between`), so that the two bars of a row are on one line. In the
// other rankings, the share bar is immediately below the share.
const BAR_CELL_CLASS_NAME = "flex h-12 flex-col items-end";

/** Returns the header row of the table of a ranking. */
export function getRankingHeader(
  metric: RankingMetric,
  entity: RankedEntityType
): TableHeaderRow {
  return {
    cells: [
      { item: "#", className: cn(RANK_COLUMN_CLASS_NAME, "text-right") },
      { item: RANKED_ENTITY_COLUMN_LABELS[entity] },
      { item: "Trend", className: TREND_COLUMN_CLASS_NAME },
      {
        item: RANKING_VALUE_COLUMN_LABELS[metric],
        className: cn(VALUE_COLUMN_CLASS_NAME, "text-right"),
      },
      { item: "Share", className: cn(SHARE_COLUMN_CLASS_NAME, "text-right") },
      {
        item: "Change",
        className: cn(MOVEMENT_COLUMN_CLASS_NAME, "text-right"),
      },
    ],
  };
}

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
 * Returns one row of the table of a ranking: the rank, the ranked entity, a
 * sparkline of the value in each period of the rolling window, the value,
 * the share of the network total and the rank movement. Each bar is below
 * the value that it refers to: the bar of the share is below the share, and
 * the bar of the fee parts is below the total fee.
 */
export function getRankedRow({
  item,
  metric,
  hasEthPrice = false,
  isSharePartial = false,
}: RankedRowOptions): TableRow {
  const { metrics } = item;
  const { primary, secondary } = formatValue(metrics, metric, hasEthPrice);
  const metricLabel = RANKING_METRIC_LABELS[metric];
  const shareLabel = metric === "blobs" ? "Blob space share" : "Share";
  const shareTotalText = isSharePartial
    ? "of the total of the entities that have a value"
    : "of the network total";
  const sharePercentage = formatSharePercentage(item.share);

  return {
    cells: [
      {
        item: (
          <span
            data-testid="ranked-row-rank"
            title={item.rank === null ? "No rank" : `Rank ${item.rank}`}
            className="tabular-nums text-contentTertiary-light dark:text-contentTertiary-dark"
          >
            {item.rank ?? NO_VALUE}
          </span>
        ),
        className: "text-right",
      },
      {
        item: <RankedEntity rollup={item.rollup} address={item.address} />,
      },
      {
        item: (
          <Sparkline
            values={item.series}
            label={`${metricLabel} in each period of the window`}
            width={SPARKLINE_WIDTH}
          />
        ),
        className: TREND_COLUMN_CLASS_NAME,
      },
      {
        item: (
          <div
            className={cn(
              BAR_CELL_CLASS_NAME,
              "text-right tabular-nums",
              // A value with no bar is in the middle of the row.
              metric === "fees" ? "justify-between" : "justify-center"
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
        ),
      },
      {
        item: (
          <div
            className={cn(
              BAR_CELL_CLASS_NAME,
              metric === "fees" ? "justify-between" : "justify-center"
            )}
          >
            <span data-testid="ranked-row-share" className="tabular-nums">
              {sharePercentage}
            </span>
            {/* A full bar is the total of the share. The bar is the same
                component as the bar of the fee parts, so that all the bars
                of a ranking look the same. */}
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
        ),
      },
      {
        item: (
          <span className="flex justify-end text-xs">
            <RankMovement
              rank={item.rank}
              previousRank={item.previousRank}
              isNew={item.isNew}
            />
          </span>
        ),
      },
    ],
  };
}
