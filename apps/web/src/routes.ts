import type { StatsSection } from "./hooks/useStatsSection";
import type { RankingCategory } from "./schemas/rankings";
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
  "total-duplicated-blobs",
  "total-blob-usage-size",
  "blob-usage-size-distribution",
  "blob-space-utilization",
  "total-blocks",
  "avg-blobs-per-block",
  "avg-blob-txs-per-block",
  "total-transactions",
  "active-addresses",
  "address-flow",
  "total-addresses",
  "total-unique-addresses",
  "active-senders",
  "active-rollups",
  "total-blob-gas-used",
  "total-blob-gas-used-comparison",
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
  rankingsCategory: (category: RankingCategory) =>
    `${routes.rankings}?category=${category}`,
};
