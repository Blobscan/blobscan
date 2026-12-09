import type { AppRouterOutputs } from "@blobscan/api";
import { prettyFormatWei } from "@blobscan/eth-format";
import { ROLLUP_DEFINITIONS } from "@blobscan/rollups";
import type { RollupDefinition } from "@blobscan/rollups";

import type { RankedEntityType, RankingMetric } from "~/schemas/rankings";
import type { Rollup } from "~/types";
import { formatBytes, formatEthFiatPrice, formatNumber } from "~/utils";

export type Ranking = AppRouterOutputs["rankings"]["get"];

export type RankingItem = Ranking["items"][number];

export type RankingMetrics = Ranking["totals"];

/** The text that shows when a value is not known. */
export const NO_VALUE = "–";

/** The text that shows when a ranking has no rows. */
export const RANKING_EMPTY_TEXT = "No activity in this window";

export const RANKED_ENTITY_COLUMN_LABELS: Record<RankedEntityType, string> = {
  rollup: "Rollup",
  address: "Address",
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
function getEfficiency(metrics: RankingMetrics): number | null {
  if (metrics.totalBlobSize <= 0n) {
    return null;
  }

  // The division keeps two decimals of the percentage.
  return (
    Number((metrics.totalBlobUsageSize * 1_000_000n) / metrics.totalBlobSize) /
    10_000
  );
}

function formatEfficiency(metrics: RankingMetrics) {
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

/** The text of the value of a ranking row. */
export type RankingValueText = {
  primary: string;
  /** A second line below the value. */
  secondary?: string;
};

/**
 * Formats the fee of a row. The total fee is not known when one or more
 * transactions have no execution fee data. Then the row shows the blob fee.
 */
function formatFeeValue(
  metrics: RankingMetrics,
  hasEthPrice: boolean
): RankingValueText {
  const isTotalFeeAvailable = metrics.totalFee !== null;
  const usd = isTotalFeeAvailable
    ? metrics.totalFeeUsd
    : metrics.totalBlobBaseFeeUsd;
  const usdText =
    hasEthPrice && usd !== null ? formatEthFiatPrice(usd) : undefined;

  return {
    primary: formatFee(metrics.totalFee ?? metrics.totalBlobBaseFee),
    secondary: isTotalFeeAvailable
      ? usdText
      : `${usdText ? `${usdText} · ` : ""}Total fee not available`,
  };
}

type RankingMetricDefinition = {
  /** The title of the ranking. */
  label: string;
  /** The header of the value column. */
  valueColumnLabel: string;
  /** The name of the share of the metric. */
  shareLabel: string;
  /** A text that tells what the ranking shows. */
  description: string;
  /** True when the value has the bar of the fee parts below it. */
  hasFeePartsBar: boolean;
  /** `hasEthPrice` is true when the network has an ETH price. */
  formatValue: (
    metrics: RankingMetrics,
    hasEthPrice: boolean
  ) => RankingValueText;
};

// All that depends on the metric is here.
export const RANKING_METRICS: Record<RankingMetric, RankingMetricDefinition> = {
  blobs: {
    label: "Blobs",
    valueColumnLabel: "Blobs",
    shareLabel: "Blob space share",
    description:
      "The ranking by the number of blobs. The percentage is the blob space share.",
    hasFeePartsBar: false,
    formatValue: (metrics) => ({ primary: formatNumber(metrics.totalBlobs) }),
  },
  transactions: {
    label: "Blob transactions",
    valueColumnLabel: "Transactions",
    shareLabel: "Share",
    description:
      "The ranking by the number of blob transactions. The percentage is the share of the network total.",
    hasFeePartsBar: false,
    formatValue: (metrics) => ({
      primary: formatNumber(metrics.totalTransactions),
    }),
  },
  fees: {
    label: "Fees",
    valueColumnLabel: "Total fee",
    shareLabel: "Share",
    description:
      "The ranking by the total fee: the blob fee, the execution base fee and the priority fee. The bar shows these three parts.",
    hasFeePartsBar: true,
    formatValue: formatFeeValue,
  },
  usageSize: {
    label: "Blob usage size",
    valueColumnLabel: "Usage size",
    shareLabel: "Share",
    description:
      "The ranking by the size of the blob data. Efficiency is the blob usage size divided by the blob size.",
    hasFeePartsBar: false,
    formatValue: (metrics) => ({
      primary: formatBytes(metrics.totalBlobUsageSize),
      secondary: `Efficiency ${formatEfficiency(metrics)}`,
    }),
  },
};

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
