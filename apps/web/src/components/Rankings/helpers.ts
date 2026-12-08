import type { AppRouterOutputs } from "@blobscan/api";
import { prettyFormatWei } from "@blobscan/eth-format";
import { ROLLUP_DEFINITIONS } from "@blobscan/rollups";
import type { RollupDefinition } from "@blobscan/rollups";

import type { RankingMetric } from "~/schemas/rankings";
import type { Rollup } from "~/types";
import { formatBytes, formatNumber } from "~/utils";

export type Ranking = AppRouterOutputs["rankings"]["get"];

export type RankingItem = Ranking["items"][number];

export type RankingMetrics = Ranking["totals"];

/** The type of thing that a ranking orders. */
export type RankedEntityType = "rollup" | "address";

/** The text that shows when a value is not known. */
export const NO_VALUE = "–";

export const RANKING_METRIC_LABELS: Record<RankingMetric, string> = {
  blobs: "Blobs",
  transactions: "Blob transactions",
  fees: "Fees",
  usageSize: "Blob usage size",
};

// The headers of the columns of a ranking.
export const RANKING_VALUE_COLUMN_LABELS: Record<RankingMetric, string> = {
  blobs: "Blobs",
  transactions: "Transactions",
  fees: "Total fee",
  usageSize: "Usage size",
};

export const RANKED_ENTITY_COLUMN_LABELS: Record<RankedEntityType, string> = {
  rollup: "Rollup",
  address: "Address",
};

export const RANKING_METRIC_DESCRIPTIONS: Record<RankingMetric, string> = {
  blobs:
    "The ranking by the number of blobs. The percentage is the blob space share.",
  transactions:
    "The ranking by the number of blob transactions. The percentage is the share of the network total.",
  fees: "The ranking by the total fee: the blob fee, the execution base fee and the priority fee. The bar shows these three parts.",
  usageSize:
    "The ranking by the size of the blob data. Efficiency is the blob usage size divided by the blob size.",
};

// The options of a ranking query. The API keeps a result for 10 minutes, so
// a new request on each focus of the window gives the same data.
export const RANKING_QUERY_OPTIONS = {
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const;

/**
 * Returns the definition of the rollup, or undefined when this version of
 * the app does not know the rollup.
 */
export function getRollupDefinition(
  rollup: string
): { id: Rollup; definition: RollupDefinition } | undefined {
  const id = rollup.toLowerCase() as Rollup;
  const definition: RollupDefinition | undefined = ROLLUP_DEFINITIONS[id];

  return definition ? { id, definition } : undefined;
}

/**
 * Returns the value that the ranking orders by, as a number. The result is
 * null when the total fee is not known. Use it only for proportions: a
 * number does not keep all the digits of a wei amount.
 */
export function getMetricValue(
  metrics: RankingMetrics,
  metric: RankingMetric
): number | null {
  switch (metric) {
    case "blobs":
      return metrics.totalBlobs;
    case "transactions":
      return metrics.totalTransactions;
    case "fees":
      return metrics.totalFee === null ? null : Number(metrics.totalFee);
    case "usageSize":
      return Number(metrics.totalBlobUsageSize);
  }
}

/**
 * Returns the part of `max` that `value` is, from 0 to 1. `max` is the value
 * of the first row of a ranking card.
 */
export function getBarFraction(value: number | null, max: number | null) {
  if (value === null || max === null || max <= 0) {
    return 0;
  }

  return Math.min(1, Math.max(0, value / max));
}

/** Formats a share from 0 to 1 as a percentage, for example "12.3%". */
export function formatSharePercentage(share: number | null | undefined) {
  if (share === null || share === undefined) {
    return NO_VALUE;
  }

  const percentage = share * 100;

  // A very small share must not show as 0%.
  if (percentage > 0 && percentage < 0.1) {
    return "<0.1%";
  }

  return `${formatNumber(percentage, "standard", {
    maximumFractionDigits: 1,
  })}%`;
}

/**
 * Returns the efficiency as a percentage: the blob usage size divided by the
 * blob size. The result is null when there is no blob size.
 */
export function getEfficiency(metrics: RankingMetrics): number | null {
  if (metrics.totalBlobSize <= 0n) {
    return null;
  }

  // The division keeps two decimals of the percentage.
  return (
    Number((metrics.totalBlobUsageSize * 1_000_000n) / metrics.totalBlobSize) /
    10_000
  );
}

export function formatEfficiency(metrics: RankingMetrics) {
  const efficiency = getEfficiency(metrics);

  return efficiency === null
    ? NO_VALUE
    : `${formatNumber(efficiency, "standard", { maximumFractionDigits: 1 })}%`;
}

/**
 * Formats a wei amount for a ranking row, for example "1.234 Ether". All the
 * rows use ether, so that the values of a ranking are easy to compare.
 */
export function formatFee(wei: bigint) {
  return prettyFormatWei(wei, {
    toUnit: "ether",
    numberFormatOpts: { notation: "standard", maximumSignificantDigits: 5 },
  });
}

/**
 * Returns the fee that a row shows. The total fee is not known when one or
 * more transactions have no execution fee data. Then the row shows the blob
 * fee.
 */
export function getDisplayedFee(metrics: RankingMetrics) {
  const isTotalFeeAvailable = metrics.totalFee !== null;

  return {
    isTotalFeeAvailable,
    wei: metrics.totalFee ?? metrics.totalBlobBaseFee,
    usd: isTotalFeeAvailable
      ? metrics.totalFeeUsd
      : metrics.totalBlobBaseFeeUsd,
  };
}

/** Formats the value of a count or size metric. */
export function formatMetricValue(
  metrics: RankingMetrics,
  metric: Exclude<RankingMetric, "fees">
) {
  switch (metric) {
    case "blobs":
      return formatNumber(metrics.totalBlobs);
    case "transactions":
      return formatNumber(metrics.totalTransactions);
    case "usageSize":
      return formatBytes(metrics.totalBlobUsageSize);
  }
}

export type RankMovementDirection = "up" | "down" | "same" | "new";

/**
 * Returns the rank movement: the previous rank minus the current rank. The
 * result is null when the entity has no rank in one of the two windows and
 * is not new.
 */
export function getRankMovement({
  rank,
  previousRank,
  isNew,
}: Pick<RankingItem, "rank" | "previousRank" | "isNew">): {
  direction: RankMovementDirection;
  positions: number;
} | null {
  if (isNew) {
    return { direction: "new", positions: 0 };
  }

  if (rank === null || previousRank === null) {
    return null;
  }

  const movement = previousRank - rank;

  if (movement === 0) {
    return { direction: "same", positions: 0 };
  }

  return {
    direction: movement > 0 ? "up" : "down",
    positions: Math.abs(movement),
  };
}
