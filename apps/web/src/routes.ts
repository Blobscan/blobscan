import type { BlobPosition } from "./types";

/**
 * The detail pages of the stats charts, in `pages/stats/`. Each page shows one
 * chart and its cards.
 */
export type StatPageName =
  | "blobs"
  | "total-blob-usage-size"
  | "blob-usage-size-distribution"
  | "total-blocks"
  | "blob-space-utilization"
  | "total-blob-gas-used-comparison"
  | "total-transactions"
  | "total-unique-addresses"
  | "total-blob-gas-used"
  | "blob-gas-price"
  | "fees"
  | "eth-price";

export const routes = {
  blobs: "/blobs",
  blocks: "/blocks",
  txs: "/txs",
  stats: "/stats",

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
};
