// The blob page gets each transaction of the blob with its category and its
// rollup.
export const BLOB_EXPAND = "transaction";

// The blob responses can have signed storage URLs that expire after one hour,
// so the page does not use a cached blob that is older than this time.
export const BLOB_STALE_TIME = 5 * 60 * 1000;

// The options of the queries of the blob page. They do not send the requests
// again when the window gets the focus or the network comes back.
export const BLOB_QUERY_OPTIONS = {
  staleTime: BLOB_STALE_TIME,
  retry: false,
  refetchOnReconnect: false,
  refetchOnWindowFocus: false,
} as const;

/**
 * The input of the `getByBlobIdV2` query of the blob page. `getAdjacentBlob`
 * with the same `expand` returns the blob in the same format (the first page
 * with the default list parameters), so its result goes in the cache entry of
 * this input. Thus, do not add other list parameters here.
 */
export function toBlobPageQueryInput(id: string) {
  return { id, expand: BLOB_EXPAND };
}
