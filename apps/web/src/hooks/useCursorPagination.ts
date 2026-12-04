import { useCallback } from "react";
import { useRouter } from "next/compat/router";

import type { PageSizeOption } from "~/components/Selectors/PageSizeSelector";
import {
  DEFAULT_PAGE_SIZE,
  normalizePaginationParams,
  paginationParamsSchema,
} from "~/schemas/pagination";

/**
 * Keeps the cursor pagination of a table in the URL (`cursor`, `page`, `ps`).
 *
 * By default, a page change scrolls to the top, as for a new page. Set
 * `scroll` to `false` for a table that is not at the top of its page, so that
 * the viewport stays at the table.
 */
export function useCursorPagination(
  pageSize = DEFAULT_PAGE_SIZE,
  { scroll = true }: { scroll?: boolean } = {}
) {
  const router = useRouter();
  const parsed = paginationParamsSchema.safeParse(router?.query ?? {});
  const params = normalizePaginationParams(
    parsed.success ? parsed.data : undefined
  );
  const hasCursor = !!params.cursor;
  const currentPage = hasCursor ? params.page : 1;

  const navigate = useCallback(
    (cursor: string | null, ps: number, page = 1) => {
      if (!router) return;
      const query = { ...router.query };
      delete query.cursor;
      delete query.p;
      delete query.page;
      query.ps = String(ps);
      if (cursor) {
        query.cursor = cursor;
        query.page = String(page);
      }
      void router.push({ pathname: router.pathname, query }, undefined, {
        scroll,
      });
    },
    [router, scroll]
  );

  const onChange = useCallback(
    (cursor: string | null, page = 1) => {
      navigate(cursor, pageSize, page);
    },
    [navigate, pageSize]
  );

  const onPageSizeChange = useCallback(
    ({ value }: PageSizeOption) => {
      navigate(null, value);
    },
    [navigate]
  );

  return {
    onChange,
    onPageSizeChange,
    cursor: params.cursor,
    hasCursor,
    currentPage,
  };
}
