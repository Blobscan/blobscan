import type {
  Ranking,
  RankingItem,
  RankingMetrics,
} from "~/components/Rankings/helpers";

export const ETHER = 10n ** 18n;

export const BLOB_SIZE = 131072n;

/** The metrics of a ranked entity. Each value is zero if not given. */
export function rankingMetrics(
  overrides: Partial<RankingMetrics> = {}
): RankingMetrics {
  return {
    totalBlobs: 0,
    totalTransactions: 0,
    totalBlobBaseFee: 0n,
    totalExecutionBaseFee: 0n,
    totalPriorityFee: 0n,
    totalFee: 0n,
    totalBlobBaseFeeUsd: null,
    totalFeeUsd: null,
    totalBlobUsageSize: 0n,
    totalBlobSize: 0n,
    ...overrides,
  };
}

/**
 * A row of a ranking. It is a rollup row if no address is given. With an
 * address, `rollup` is the rollup label of the address.
 */
export function rankingItem({
  metrics,
  rollup,
  address,
  ...overrides
}: Partial<Omit<RankingItem, "metrics" | "entity">> & {
  metrics?: Partial<RankingMetrics>;
  rollup?: string | null;
  address?: string;
} = {}): RankingItem {
  return {
    rank: 1,
    previousRank: 1,
    isNew: false,
    entity: address
      ? { type: "address", address, rollup: rollup ?? null }
      : { type: "rollup", rollup: rollup ?? "base" },
    share: 0.5,
    series: [1, 2, 3],
    metrics: rankingMetrics(metrics),
    ...overrides,
  };
}

/** The response of `rankings.get`. */
export function ranking({
  items = [],
  totals,
  other,
  totalItems = items.length,
}: {
  items?: RankingItem[];
  totals?: Partial<RankingMetrics>;
  other?: Partial<RankingMetrics>;
  totalItems?: number;
} = {}): Ranking {
  const start = new Date("2026-12-07T00:00:00Z");

  return {
    window: {
      granularity: "hour",
      start,
      previousStart: new Date("2026-12-06T00:00:00Z"),
      periodStarts: [start],
    },
    totals: rankingMetrics(totals),
    other: rankingMetrics(other),
    totalItems,
    isSharePartial: false,
    items,
  };
}
