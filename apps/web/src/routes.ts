import type { StatsSection } from "./hooks/useStatsSection";
import type { BlobPosition } from "./types";

/**
 * The detail pages of the stats charts, at `/stats/<name>`. Each page shows
 * its charts and their cards, usually one chart. `STATS_CHART_PAGES` gives
 * the section, the title and the description of each page. The order of the
 * pages is the order of the charts in their section: on the stats page and
 * in the chart menu of a detail page.
 */
export const STAT_PAGE_NAMES = [
  "blobs",
  "total-blob-usage-size",
  "blob-usage-size-distribution",
  "blob-space-utilization",
  "total-blocks",
  "total-blob-gas-used-comparison",
  "total-transactions",
  "total-unique-addresses",
  "total-blob-gas-used",
  "blob-gas-price",
  "fees",
  "total-fees",
  "tx-fees-saved",
  "avg-fees",
  "blob-cost-per-kib",
  "blob-fee-headroom",
  "eth-price",
] as const;

export type StatPageName = (typeof STAT_PAGE_NAMES)[number];

/** The query of a ranking page. A value that is not set uses its default. */
export type RankingsQuery = {
  timeFrame?: string;
  metric?: string;
  sort?: string;
};

function withQuery(path: string, query: RankingsQuery = {}) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(key, value);
    }
  }

  const search = params.toString();

  return search ? `${path}?${search}` : path;
}

export const routes = {
  blobs: "/blobs",
  blocks: "/blocks",
  txs: "/txs",
  stats: "/stats",
  rankings: "/rankings",

  address: (address: string) => `/address/${address}`,
  // The position (`?tx=&index=`) tells the previous and next arrows where
  // they are. The page content is the same for each position. Crawlers must
  // not request position URLs. Refer to `BlobLink` and `public/robots.txt`.
  blob: (id: string, position?: BlobPosition) =>
    position
      ? `/blob/${id}?tx=${position.txHash}&index=${position.index}`
      : `/blob/${id}`,
  block: (id: string | number) => `/block/${id}`,
  tx: (hash: string) => `/tx/${hash}`,
  statPage: (name: StatPageName) => `/stats/${name}`,
  statsSection: (section: StatsSection) => `${routes.stats}?tab=${section}`,
  // The rankings overview has one window selector, so it reads only the
  // time frame.
  rankingsOverview: (query?: Pick<RankingsQuery, "timeFrame">) =>
    withQuery("/rankings", query),
  rollupRankings: (query?: RankingsQuery) =>
    withQuery("/rankings/rollups", query),
  addressRankings: (query?: RankingsQuery) =>
    withQuery("/rankings/addresses", query),
};
