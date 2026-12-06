import type { BlobPosition } from "./types";

/** The names of the pages in `pages/stats/` that show one stat. */
export type StatPageName =
  | "avg-blob-base-fee"
  | "blob-gas-price"
  | "blob-space-utilization"
  | "blob-usage-size-distribution"
  | "eth-price"
  | "total-blob-base-fees"
  | "total-blob-gas-used"
  | "total-blob-gas-used-comparison"
  | "total-blob-size"
  | "total-blob-usage-size"
  | "total-blobs"
  | "total-blocks"
  | "total-transactions"
  | "total-unique-addresses";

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
