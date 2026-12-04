// The blob page gets each transaction of the blob with its category and its
// rollup.
export const BLOB_EXPAND = "transaction";

// The number of transactions in each page of the transactions table of the
// blob page. It is small, so that the table does not push the blob data far
// down the page.
export const BLOB_TRANSACTIONS_PAGE_SIZE = 10;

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
 * with the same `expand` and `ps` returns the blob in the same format, so its
 * result goes in the cache entry of this input. `getAdjacentBlob` uses the
 * default sort and type, so do not add other list parameters here.
 */
export function toBlobPageQueryInput(id: string) {
  return { id, expand: BLOB_EXPAND, ps: BLOB_TRANSACTIONS_PAGE_SIZE };
}

/**
 * The cursor to put in the URL for a page of the transactions table. The
 * first page comes from the blob, so it has no cursor, also when the API
 * gives a `previousCursor` for it.
 */
export function toBlobTransactionsPageCursor(
  cursor: string | null,
  page = 1
): string | null {
  return page > 1 ? cursor : null;
}
